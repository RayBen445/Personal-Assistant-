const TelegramBot = require('node-telegram-bot-api');
const Logger = require('../utils/logger');

class TelegramService {
    constructor() {
        this.logger = new Logger();
        this.bot = null;
        this.isInitialized = false;
        this.targetUserId = '7858100417'; // Heritage Oladoye's Telegram user ID
    }

    /**
     * Initialize Telegram bot
     */
    async initialize(token) {
        try {
            if (!token) {
                throw new Error('Telegram bot token is required');
            }

            this.bot = new TelegramBot(token, { polling: true });
            this.isInitialized = true;

            // Set up bot info
            const botInfo = await this.bot.getMe();
            this.logger.info('Telegram bot initialized', { 
                botName: botInfo.username,
                botId: botInfo.id 
            });

            // Set up message handlers
            this.setupMessageHandlers();

            return true;
        } catch (error) {
            this.logger.error('Failed to initialize Telegram bot', { error: error.message });
            return false;
        }
    }

    /**
     * Set up message handlers
     */
    setupMessageHandlers() {
        // Handle all text messages
        this.bot.on('message', async (msg) => {
            try {
                // Only respond to the target user
                if (msg.from.id.toString() !== this.targetUserId) {
                    this.logger.info('Ignored message from unauthorized user', { 
                        userId: msg.from.id,
                        username: msg.from.username 
                    });
                    return;
                }

                await this.handleMessage(msg);
            } catch (error) {
                this.logger.error('Error handling Telegram message', { error: error.message });
            }
        });

        // Handle photos
        this.bot.on('photo', async (msg) => {
            if (msg.from.id.toString() !== this.targetUserId) return;
            await this.handlePhoto(msg);
        });

        // Handle documents
        this.bot.on('document', async (msg) => {
            if (msg.from.id.toString() !== this.targetUserId) return;
            await this.handleDocument(msg);
        });

        this.logger.info('Telegram message handlers set up');
    }

    /**
     * Handle incoming text messages
     */
    async handleMessage(msg) {
        const chatId = msg.chat.id;
        const text = msg.text;
        const userName = msg.from.first_name || msg.from.username || 'User';

        this.logger.info('Received Telegram message', { 
            chatId, 
            userName,
            messageLength: text?.length || 0 
        });

        try {
            // Import message handler here to avoid circular dependency
            const MessageHandler = require('../handlers/messageHandler');
            const messageHandler = new MessageHandler();

            // Create a mock WhatsApp-like message object for compatibility
            const mockMessage = {
                body: text,
                from: `telegram_${chatId}`,
                hasMedia: false,
                type: 'chat'
            };

            // Process message through existing handler
            const response = await messageHandler.handleMessage(mockMessage, userName);
            
            if (response) {
                await this.sendMessage(chatId, response);
            }
        } catch (error) {
            this.logger.error('Error processing Telegram message', { error: error.message });
            await this.sendMessage(chatId, 'Sorry, I encountered an error processing your message. Please try again.');
        }
    }

    /**
     * Handle photo messages
     */
    async handlePhoto(msg) {
        const chatId = msg.chat.id;
        const userName = msg.from.first_name || msg.from.username || 'User';

        try {
            // Get the highest resolution photo
            const photo = msg.photo[msg.photo.length - 1];
            const fileId = photo.file_id;

            // Get file path
            const file = await this.bot.getFile(fileId);
            const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`;

            // Download and convert to base64
            const response = await fetch(fileUrl);
            const buffer = await response.buffer();
            const base64Image = buffer.toString('base64');

            // Process image through AI service
            const AIService = require('./ai');
            const aiService = new AIService();
            
            const caption = msg.caption || '';
            const analysis = await aiService.analyzeImage(base64Image, caption);
            
            await this.sendMessage(chatId, analysis);
        } catch (error) {
            this.logger.error('Error processing Telegram photo', { error: error.message });
            await this.sendMessage(chatId, 'I can see you sent an image. Image analysis is available - I can analyze images and describe their contents when properly configured.');
        }
    }

    /**
     * Handle document messages
     */
    async handleDocument(msg) {
        const chatId = msg.chat.id;
        const doc = msg.document;
        const fileName = doc.file_name;

        try {
            await this.sendMessage(chatId, `I received your document: ${fileName}. Document analysis capabilities are being developed for CS Assistant.`);
        } catch (error) {
            this.logger.error('Error processing Telegram document', { error: error.message });
        }
    }

    /**
     * Send message to Telegram chat
     */
    async sendMessage(chatId, text, options = {}) {
        try {
            if (!this.isInitialized || !this.bot) {
                throw new Error('Telegram bot not initialized');
            }

            const messageOptions = {
                parse_mode: 'Markdown',
                disable_web_page_preview: true,
                ...options
            };

            await this.bot.sendMessage(chatId, text, messageOptions);
            this.logger.info('Telegram message sent', { chatId, messageLength: text.length });
        } catch (error) {
            this.logger.error('Failed to send Telegram message', { error: error.message });
            
            // Try sending without markdown if formatting fails
            try {
                await this.bot.sendMessage(chatId, text, { disable_web_page_preview: true });
            } catch (retryError) {
                this.logger.error('Failed to send Telegram message (retry)', { error: retryError.message });
            }
        }
    }

    /**
     * Send photo to Telegram chat
     */
    async sendPhoto(chatId, photoBuffer, caption = '') {
        try {
            if (!this.isInitialized || !this.bot) {
                throw new Error('Telegram bot not initialized');
            }

            await this.bot.sendPhoto(chatId, photoBuffer, { caption });
            this.logger.info('Telegram photo sent', { chatId });
        } catch (error) {
            this.logger.error('Failed to send Telegram photo', { error: error.message });
        }
    }

    /**
     * Get bot information
     */
    async getBotInfo() {
        try {
            if (!this.isInitialized || !this.bot) {
                return null;
            }
            return await this.bot.getMe();
        } catch (error) {
            this.logger.error('Failed to get bot info', { error: error.message });
            return null;
        }
    }

    /**
     * Stop the bot
     */
    stop() {
        try {
            if (this.bot) {
                this.bot.stopPolling();
                this.logger.info('Telegram bot stopped');
            }
        } catch (error) {
            this.logger.error('Error stopping Telegram bot', { error: error.message });
        }
    }
}

module.exports = TelegramService;