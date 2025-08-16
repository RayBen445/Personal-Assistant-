const { MessageMedia } = require('whatsapp-web.js');
const Logger = require('../utils/logger');

class WhatsAppService {
    constructor() {
        this.logger = new Logger();
    }

    /**
     * Send a text message
     */
    async sendMessage(client, chatId, message) {
        try {
            await client.sendMessage(chatId, message);
            this.logger.log('Message sent', { chatId, messageLength: message.length });
        } catch (error) {
            this.logger.error('Failed to send message', { chatId, error: error.message });
            throw error;
        }
    }

    /**
     * Send an image with caption
     */
    async sendImage(client, chatId, imageUrl, caption = '') {
        try {
            const media = await MessageMedia.fromUrl(imageUrl);
            await client.sendMessage(chatId, media, { caption });
            this.logger.log('Image sent', { chatId, caption });
        } catch (error) {
            this.logger.error('Failed to send image', { chatId, error: error.message });
            throw error;
        }
    }

    /**
     * Get contact info
     */
    async getContactInfo(client, number) {
        try {
            const contact = await client.getContactById(number);
            return {
                number: contact.number,
                name: contact.name || contact.pushname || 'Unknown',
                isUser: contact.isUser,
                isGroup: contact.isGroup
            };
        } catch (error) {
            this.logger.error('Failed to get contact info', { number, error: error.message });
            return {
                number,
                name: 'Unknown',
                isUser: true,
                isGroup: false
            };
        }
    }

    /**
     * Download media from message
     */
    async downloadMedia(message) {
        try {
            if (!message.hasMedia) {
                return null;
            }

            const media = await message.downloadMedia();
            return {
                data: media.data,
                mimetype: media.mimetype,
                filename: media.filename || 'unknown'
            };
        } catch (error) {
            this.logger.error('Failed to download media', { error: error.message });
            throw error;
        }
    }

    /**
     * Check if user is the owner
     */
    isOwner(number) {
        const ownerNumber = process.env.OWNER_NUMBER?.replace(/\D/g, '');
        const userNumber = number.replace(/\D/g, '');
        return ownerNumber && userNumber.endsWith(ownerNumber);
    }

    /**
     * Format phone number
     */
    formatNumber(number) {
        return number.replace(/\D/g, '');
    }

    /**
     * Get chat info
     */
    async getChatInfo(client, chatId) {
        try {
            const chat = await client.getChatById(chatId);
            return {
                id: chat.id._serialized,
                name: chat.name,
                isGroup: chat.isGroup,
                participants: chat.participants?.length || 0
            };
        } catch (error) {
            this.logger.error('Failed to get chat info', { chatId, error: error.message });
            return null;
        }
    }

    /**
     * Send typing indicator
     */
    async sendTyping(client, chatId, duration = 3000) {
        try {
            const chat = await client.getChatById(chatId);
            await chat.sendStateTyping();
            
            setTimeout(async () => {
                try {
                    await chat.clearState();
                } catch (error) {
                    // Ignore errors when clearing typing state
                }
            }, duration);
        } catch (error) {
            // Ignore typing errors as they're not critical
            this.logger.log('Typing state error (non-critical)', { chatId, error: error.message });
        }
    }

    /**
     * Check if message is a reply
     */
    isReply(message) {
        return message.hasQuotedMsg || message.quotedMsg;
    }

    /**
     * Get quoted message
     */
    async getQuotedMessage(message) {
        try {
            if (!this.isReply(message)) {
                return null;
            }
            return await message.getQuotedMessage();
        } catch (error) {
            this.logger.error('Failed to get quoted message', { error: error.message });
            return null;
        }
    }
}

module.exports = WhatsAppService;
