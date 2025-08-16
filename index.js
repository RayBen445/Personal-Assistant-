const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const WhatsAppService = require('./services/whatsapp');
const DatabaseService = require('./services/database');
const MessageHandler = require('./handlers/messageHandler');
const TelegramService = require('./services/telegram');
const TelegramMessageHandler = require('./handlers/telegramHandler');
const Logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Initialize services
const logger = new Logger();
const database = new DatabaseService();
const messageHandler = new MessageHandler();
const telegramService = new TelegramService();
const telegramMessageHandler = new TelegramMessageHandler();

// WhatsApp client configuration
const client = new Client({
    authStrategy: new LocalAuth({
        clientId: process.env.SESSION_ID || 'cs-assistant-whatsapp'
    }),
    puppeteer: {
        headless: true,
        executablePath: '/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--disable-software-rasterizer',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-features=TranslateUI',
            '--no-first-run',
            '--no-default-browser-check',
            '--mute-audio',
            '--disable-ipc-flooding-protection'
        ]
    }
});

// WhatsApp event handlers
client.on('qr', (qr) => {
    console.log('\n=== WhatsApp AI Assistant ===');
    console.log('Scan the QR code below with your WhatsApp to connect:');
    qrcode.generate(qr, { small: true });
    logger.log('QR code generated for WhatsApp connection');
});

client.on('ready', () => {
    console.log('\n✅ WhatsApp AI Assistant is ready!');
    console.log(`📱 Connected and listening for messages...`);
    logger.log('WhatsApp client connected successfully');
});

client.on('authenticated', () => {
    logger.log('WhatsApp client authenticated');
});

client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
    logger.error('WhatsApp authentication failed', { error: msg });
});

client.on('disconnected', (reason) => {
    console.log('❌ WhatsApp disconnected:', reason);
    logger.log('WhatsApp client disconnected', { reason });
});

// Message handling
client.on('message', async (message) => {
    try {
        // Skip group messages and status updates - CS Assistant only works in direct messages
        if (message.from.includes('@g.us')) {
            // Send a warning message to group and ignore
            try {
                await message.reply('🚫 CS Assistant only works in direct messages. Please send me a private message to chat with me!');
            } catch (error) {
                // Ignore if can't send to group
            }
            return;
        }
        
        if (message.from.includes('status@broadcast')) {
            return;
        }

        // Skip own messages
        if (message.fromMe) {
            return;
        }

        logger.log('Received message', {
            from: message.from,
            type: message.type,
            hasMedia: message.hasMedia
        });

        await messageHandler.handleMessage(client, message);
    } catch (error) {
        logger.error('Error handling message', { error: error.message, stack: error.stack });
        
        try {
            await message.reply('Sorry, I encountered an error processing your message. Please try again.');
        } catch (replyError) {
            logger.error('Error sending error reply', { error: replyError.message });
        }
    }
});

// Basic API endpoints
app.get('/', (req, res) => {
    res.json({
        status: 'running',
        service: 'WhatsApp AI Assistant',
        version: '1.0.0',
        timestamp: new Date().toISOString()
    });
});

app.get('/health', (req, res) => {
    const isWhatsAppReady = client.info ? true : false;
    res.json({
        status: 'healthy',
        whatsapp: isWhatsAppReady ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

app.get('/stats', (req, res) => {
    const users = database.getAllUsers();
    res.json({
        totalUsers: users.length,
        activeUsers: users.filter(u => u.lastActive > Date.now() - 24 * 60 * 60 * 1000).length,
        timestamp: new Date().toISOString()
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    try {
        // Stop Telegram bot
        if (telegramService && telegramService.isInitialized) {
            telegramService.stop();
            console.log('✅ Telegram bot stopped');
        }
        
        // Destroy WhatsApp client
        await client.destroy();
        console.log('✅ WhatsApp client destroyed');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
    }
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection', { reason, promise });
});

process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
    process.exit(1);
});

// Start the application
async function start() {
    try {
        // Initialize database
        await database.initialize();
        console.log('✅ Database initialized');

        // Start Express server
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
        });

        // Initialize Telegram bot if token is provided
        const telegramToken = process.env.TELEGRAM_BOT_TOKEN;
        if (telegramToken) {
            console.log('🔄 Initializing Telegram bot...');
            const telegramInitialized = await telegramService.initialize(telegramToken);
            if (telegramInitialized) {
                console.log('✅ Telegram bot initialized');
            } else {
                console.log('⚠️ Telegram bot initialization failed');
            }
        } else {
            console.log('ℹ️ Telegram bot token not provided - Telegram integration disabled');
        }

        // Initialize WhatsApp client
        console.log('🔄 Initializing WhatsApp client...');
        await client.initialize();
    } catch (error) {
        console.error('❌ Failed to start application:', error);
        logger.error('Application startup failed', { error: error.message, stack: error.stack });
        process.exit(1);
    }
}

start();
