const AIService = require('../services/ai');
const DatabaseService = require('../services/database');
const WhatsAppService = require('../services/whatsapp');
const TranslationService = require('../services/translation');
const NotesService = require('../services/notes');
const RemindersService = require('../services/reminders');
const OwnerHandler = require('./ownerHandler');
const Logger = require('../utils/logger');
const Helpers = require('../utils/helpers');

class MessageHandler {
    constructor() {
        this.aiService = new AIService();
        this.database = new DatabaseService();
        this.whatsappService = new WhatsAppService();
        this.translationService = new TranslationService();
        this.notesService = new NotesService();
        this.remindersService = new RemindersService();
        this.ownerHandler = new OwnerHandler();
        this.logger = new Logger();
        
        this.initializeServices();
    }

    /**
     * Initialize all services
     */
    async initializeServices() {
        try {
            await this.database.initialize();
            await this.remindersService.initialize();
            
            // Set reminder callback
            this.remindersService.setReminderCallback(async (userId, reminder) => {
                try {
                    const formattedNumber = `${userId}@c.us`;
                    const message = `⏰ *Reminder*\n\n${reminder.content}\n\n_Set on ${new Date(reminder.created).toLocaleString()}_`;
                    
                    // This would need to be called with client context
                    // For now, log the reminder
                    this.logger.log('Reminder due', { userId, reminder: reminder.content });
                } catch (error) {
                    this.logger.error('Failed to send reminder', { userId, error: error.message });
                }
            });
            
            this.logger.log('Message handler services initialized');
        } catch (error) {
            this.logger.error('Failed to initialize message handler services', { error: error.message });
        }
    }

    /**
     * Main message handling function
     */
    async handleMessage(client, message) {
        const startTime = Date.now();
        
        try {
            // Get user information
            const contact = await this.whatsappService.getContactInfo(client, message.from);
            const user = await this.database.getUser(message.from);
            
            // Update user name if we have it
            if (contact.name && contact.name !== 'Unknown' && contact.name !== user.name) {
                await this.database.updateUser(message.from, { name: contact.name });
                user.name = contact.name;
            }

            // Increment message count
            await this.database.incrementMessageCount(message.from);

            // Check if user is owner
            const isOwner = this.whatsappService.isOwner(message.from);
            
            // Create user context
            const userContext = {
                ...user,
                isOwner,
                name: user.name || contact.name
            };

            // Send typing indicator
            await this.whatsappService.sendTyping(client, message.from);

            // Handle different message types
            let response = '';
            
            if (message.hasMedia) {
                response = await this.handleMediaMessage(client, message, userContext);
            } else {
                response = await this.handleTextMessage(client, message, userContext);
            }

            // Send response
            if (response) {
                await this.whatsappService.sendMessage(client, message.from, response);
            }

            // Log successful handling
            const duration = Date.now() - startTime;
            this.logger.logUserActivity(message.from, 'message_handled', {
                type: message.type,
                hasMedia: message.hasMedia,
                responseLength: response.length,
                duration
            });

        } catch (error) {
            this.logger.error('Error in handleMessage', {
                from: message.from,
                error: error.message,
                stack: error.stack
            });
            
            // Send error response
            try {
                await this.whatsappService.sendMessage(
                    client, 
                    message.from, 
                    "I'm sorry, I encountered an error processing your message. Please try again in a moment."
                );
            } catch (sendError) {
                this.logger.error('Failed to send error message', { error: sendError.message });
            }
        }
    }

    /**
     * Handle text messages
     */
    async handleTextMessage(client, message, userContext) {
        const messageText = message.body.trim();
        
        // Handle owner-specific commands first
        if (userContext.isOwner) {
            const ownerResponse = await this.ownerHandler.handleOwnerCommand(messageText, userContext);
            if (ownerResponse) {
                return ownerResponse;
            }
        }

        // Handle notes commands
        if (this.notesService.isNoteCommand(messageText)) {
            const noteContent = this.notesService.extractNoteContent(messageText);
            const note = await this.notesService.addNote(message.from, noteContent);
            return `📝 Note saved!\n\n*Content:* ${note.content}\n*ID:* ${note.id}\n*Created:* ${new Date(note.created).toLocaleString()}`;
        }

        if (this.notesService.isNotesRequest(messageText)) {
            const notes = await this.notesService.getNotes(message.from);
            return this.notesService.formatNotesDisplay(notes);
        }

        if (this.notesService.isNotesSearch(messageText)) {
            const searchTerm = this.notesService.extractSearchTerm(messageText);
            const results = await this.notesService.searchNotes(message.from, searchTerm);
            
            if (results.length === 0) {
                return `🔍 No notes found containing "${searchTerm}".`;
            }
            
            return this.notesService.formatNotesDisplay(results);
        }

        if (this.notesService.isNoteDelete(messageText)) {
            const noteId = this.notesService.extractNoteId(messageText);
            if (noteId) {
                const deleted = await this.notesService.deleteNote(message.from, noteId);
                if (deleted) {
                    return `🗑️ Note deleted: "${deleted.content}"`;
                }
                return `❌ Note with ID ${noteId} not found.`;
            }
            return `❌ Please specify a note ID to delete (e.g., "delete note 123").`;
        }

        if (this.notesService.isNoteUpdate(messageText)) {
            const noteId = this.notesService.extractNoteId(messageText);
            const newContent = this.notesService.extractUpdateContent(messageText);
            
            if (noteId && newContent) {
                const updated = await this.notesService.updateNote(message.from, noteId, newContent);
                if (updated) {
                    return `✏️ Note updated!\n\n*New content:* ${updated.content}\n*Updated:* ${new Date(updated.updated).toLocaleString()}`;
                }
                return `❌ Note with ID ${noteId} not found.`;
            }
            return `❌ Please specify note ID and new content (e.g., "update note 123: new content").`;
        }

        // Handle reminder commands
        if (this.remindersService.isReminderCommand(messageText)) {
            const reminderInfo = this.remindersService.extractReminderInfo(messageText);
            const dueDate = this.remindersService.parseDateTime(reminderInfo.timeText);
            
            const reminder = await this.remindersService.addReminder(message.from, reminderInfo.content, dueDate);
            return `⏰ Reminder set!\n\n*Task:* ${reminder.content}\n*Due:* ${new Date(reminder.dueDate).toLocaleString()}\n*ID:* ${reminder.id}`;
        }

        if (this.remindersService.isRemindersRequest(messageText)) {
            const reminders = await this.remindersService.getReminders(message.from);
            return this.remindersService.formatRemindersDisplay(reminders);
        }

        if (this.remindersService.isReminderComplete(messageText)) {
            const reminderId = this.remindersService.extractReminderId(messageText);
            if (reminderId) {
                const completed = await this.remindersService.completeReminder(message.from, reminderId);
                if (completed) {
                    return `✅ Reminder completed: "${completed.content}"`;
                }
                return `❌ Reminder with ID ${reminderId} not found.`;
            }
            return `❌ Please specify a reminder ID to complete (e.g., "complete reminder 123").`;
        }

        // Handle translation requests
        if (this.translationService.isTranslationRequest(messageText)) {
            const textToTranslate = this.translationService.extractTextToTranslate(messageText);
            const targetLanguage = this.translationService.extractTranslationTarget(messageText);
            
            const translated = await this.translationService.translateText(textToTranslate, targetLanguage);
            return `🌐 *Translation to ${targetLanguage}:*\n\n${translated}`;
        }

        // Handle image generation requests
        if (this.aiService.detectImageRequest(messageText)) {
            const imagePrompt = this.aiService.extractImagePrompt(messageText);
            
            try {
                const generatedImage = await this.aiService.generateImage(imagePrompt);
                await this.whatsappService.sendImage(client, message.from, generatedImage.url, `🎨 Generated image: "${imagePrompt}"`);
                return null; // Image already sent
            } catch (error) {
                return `❌ Sorry, I couldn't generate that image. Please try a different description.`;
            }
        }

        // Handle code analysis
        if (Helpers.isCodeText(messageText)) {
            const language = Helpers.detectCodeLanguage(messageText);
            const analysis = await this.aiService.analyzeCode(messageText, language);
            return `🔍 *Code Analysis (${language}):*\n\n${analysis}`;
        }

        // Check for creative content requests
        if (this.isCreativeRequest(messageText)) {
            const { type, topic, style } = this.extractCreativeInfo(messageText);
            const content = await this.aiService.generateCreativeContent(type, topic, style);
            return `✨ *${type.charAt(0).toUpperCase() + type.slice(1)}:*\n\n${content}`;
        }

        // Check for problem-solving requests
        if (this.isProblemRequest(messageText)) {
            const problem = this.extractProblem(messageText);
            const solution = await this.aiService.solveProblem(problem);
            return `🧠 *Problem Solution:*\n\n${solution}`;
        }

        // General AI conversation
        const response = await this.aiService.generateResponse(messageText, userContext);
        return response;
    }

    /**
     * Handle media messages (images, documents, audio)
     */
    async handleMediaMessage(client, message, userContext) {
        try {
            const media = await this.whatsappService.downloadMedia(message);
            
            if (!media) {
                return "I couldn't download the media you sent. Please try again.";
            }

            // Handle images
            if (media.mimetype.startsWith('image/')) {
                const query = message.body || '';
                const analysis = await this.aiService.analyzeImage(media.data, query);
                return `🖼️ *Image Analysis:*\n\n${analysis}`;
            }

            // Handle documents
            if (media.mimetype === 'application/pdf' || 
                media.mimetype.includes('text/') ||
                media.mimetype.includes('document')) {
                
                // For now, just acknowledge document receipt
                return `📄 I received your document "${media.filename}". Document analysis is coming soon! For now, you can copy and paste text content for me to analyze.`;
            }

            // Handle audio
            if (media.mimetype.startsWith('audio/')) {
                // Audio transcription would require saving file first
                return `🎵 I received your audio message. Audio transcription is coming soon! For now, you can send text messages.`;
            }

            return "I received your media file but I'm not sure how to process this type yet. Try sending an image for analysis!";

        } catch (error) {
            this.logger.error('Error handling media message', { error: error.message });
            return "Sorry, I had trouble processing your media file. Please try again.";
        }
    }

    /**
     * Check if message is requesting creative content
     */
    isCreativeRequest(message) {
        const creativeKeywords = [
            'write a story', 'create a story', 'tell me a story',
            'write a poem', 'create a poem', 'make a poem',
            'write a post', 'social media post', 'create a post',
            'write an article', 'create an article'
        ];

        const lowerMessage = message.toLowerCase();
        return creativeKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract creative content information
     */
    extractCreativeInfo(message) {
        const lowerMessage = message.toLowerCase();
        
        let type = 'story';
        if (lowerMessage.includes('poem')) type = 'poem';
        else if (lowerMessage.includes('post')) type = 'social';
        else if (lowerMessage.includes('article')) type = 'article';

        // Extract topic (simplified)
        const topic = message
            .replace(/^(write|create|make|tell me)\s+a\s+(story|poem|post|article)\s*(about\s+)?/i, '')
            .replace(/\s+(in\s+\w+\s+style|style\s*:\s*\w+)$/i, '')
            .trim();

        // Extract style if mentioned
        const styleMatch = message.match(/(?:in\s+(\w+)\s+style|style\s*:\s*(\w+))/i);
        const style = styleMatch ? (styleMatch[1] || styleMatch[2]) : '';

        return {
            type,
            topic: topic || 'general',
            style
        };
    }

    /**
     * Check if message is requesting problem solving
     */
    isProblemRequest(message) {
        const problemKeywords = [
            'help me solve', 'how to solve', 'solve this problem',
            'help with', 'explain how', 'how do i', 'how can i',
            'problem:', 'issue:', 'challenge:'
        ];

        const lowerMessage = message.toLowerCase();
        return problemKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract problem from message
     */
    extractProblem(message) {
        return message
            .replace(/^(help me solve|how to solve|solve this problem|help with|explain how|how do i|how can i)\s*/i, '')
            .replace(/^(problem|issue|challenge):\s*/i, '')
            .trim();
    }
}

module.exports = MessageHandler;
