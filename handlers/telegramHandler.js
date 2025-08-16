const AIService = require('../services/ai');
const TranslationService = require('../services/translation');
const NotesService = require('../services/notes');
const RemindersService = require('../services/reminders');
const Logger = require('../utils/logger');

class TelegramMessageHandler {
    constructor() {
        this.aiService = new AIService();
        this.translationService = new TranslationService();
        this.notesService = new NotesService();
        this.remindersService = new RemindersService();
        this.logger = new Logger();
        
        console.log('✅ Telegram message handler services initialized');
    }

    /**
     * Handle incoming Telegram messages
     */
    async handleMessage(msg, userName = 'User') {
        try {
            const text = msg.text?.toLowerCase() || '';
            const originalText = msg.text || '';
            const userId = `telegram_${msg.chat.id}`;

            this.logger.info('Processing Telegram message', { 
                userId, 
                userName, 
                messageLength: originalText.length 
            });

            // Handle different types of requests naturally
            if (this.isTranslationRequest(text)) {
                return await this.handleTranslation(originalText, userId, userName);
            } else if (this.isNoteRequest(text)) {
                return await this.handleNotes(originalText, userId, userName);
            } else if (this.isReminderRequest(text)) {
                return await this.handleReminders(originalText, userId, userName);
            } else if (this.isImageGenerationRequest(text)) {
                return await this.handleImageGeneration(originalText, userId, userName);
            } else if (this.isCodeAnalysisRequest(text)) {
                return await this.handleCodeAnalysis(originalText, userId, userName);
            } else if (this.isCreativeContentRequest(text)) {
                return await this.handleCreativeContent(originalText, userId, userName);
            } else if (this.isProblemSolvingRequest(text)) {
                return await this.handleProblemSolving(originalText, userId, userName);
            } else {
                // General conversation
                return await this.handleConversation(originalText, userId, userName);
            }
        } catch (error) {
            this.logger.error('Error in Telegram message handler', { error: error.message });
            return 'Sorry, I encountered an error processing your message. Please try again.';
        }
    }

    /**
     * Check if message is a translation request
     */
    isTranslationRequest(text) {
        const translationKeywords = [
            'translate', 'translation', 'convert to', 'in english', 'in spanish', 
            'in french', 'in german', 'in chinese', 'in japanese', 'in arabic',
            'what does', 'mean in', 'language'
        ];
        return translationKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Check if message is about notes
     */
    isNoteRequest(text) {
        const noteKeywords = [
            'note', 'notes', 'remember', 'save this', 'write down', 
            'keep track', 'jot down', 'record'
        ];
        return noteKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Check if message is about reminders
     */
    isReminderRequest(text) {
        const reminderKeywords = [
            'remind', 'reminder', 'schedule', 'alert', 'notify', 
            'appointment', 'meeting', 'deadline', 'tomorrow', 'later'
        ];
        return reminderKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Check if message is requesting image generation
     */
    isImageGenerationRequest(text) {
        const imageKeywords = [
            'generate image', 'create image', 'make image', 'draw', 'picture of',
            'image of', 'photo of', 'illustration', 'artwork'
        ];
        return imageKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Check if message is requesting code analysis
     */
    isCodeAnalysisRequest(text) {
        const codeKeywords = [
            'code', 'programming', 'function', 'variable', 'class', 'method',
            'bug', 'error', 'debug', 'review my code', 'check this code'
        ];
        return codeKeywords.some(keyword => text.includes(keyword)) && 
               (text.includes('review') || text.includes('analyze') || text.includes('check') || text.includes('{') || text.includes('def ') || text.includes('function'));
    }

    /**
     * Check if message is requesting creative content
     */
    isCreativeContentRequest(text) {
        const creativeKeywords = [
            'write a story', 'create story', 'poem', 'article', 'blog post',
            'social media post', 'creative writing', 'essay'
        ];
        return creativeKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Check if message is asking for problem solving
     */
    isProblemSolvingRequest(text) {
        const problemKeywords = [
            'how to', 'help me', 'solve', 'problem', 'issue', 'stuck', 
            'figure out', 'understand', 'explain', 'tutorial'
        ];
        return problemKeywords.some(keyword => text.includes(keyword));
    }

    /**
     * Handle translation requests
     */
    async handleTranslation(text, userId, userName) {
        try {
            const result = await this.translationService.translateText(text);
            return `Here's the translation, ${userName}:\n\n${result}`;
        } catch (error) {
            return `Hi ${userName}! I can help with translations. What would you like me to translate?`;
        }
    }

    /**
     * Handle notes requests
     */
    async handleNotes(text, userId, userName) {
        try {
            // Extract note content (simple approach)
            let noteContent = text.replace(/note|notes|remember|save this|write down|keep track|jot down|record/gi, '').trim();
            
            if (noteContent.length > 10) {
                await this.notesService.addNote(userId, noteContent, userName);
                return `Note saved, ${userName}! I'll remember: "${noteContent}"`;
            } else {
                const notes = await this.notesService.getAllNotes(userId);
                if (notes.length > 0) {
                    const notesList = notes.slice(0, 5).map((note, index) => 
                        `${index + 1}. ${note.content.substring(0, 100)}${note.content.length > 100 ? '...' : ''}`
                    ).join('\n');
                    return `Here are your recent notes, ${userName}:\n\n${notesList}`;
                } else {
                    return `You don't have any notes yet, ${userName}. Tell me what you'd like me to remember!`;
                }
            }
        } catch (error) {
            return `I can help you save and manage notes, ${userName}. What would you like me to remember?`;
        }
    }

    /**
     * Handle reminders requests
     */
    async handleReminders(text, userId, userName) {
        try {
            // Simple reminder parsing (can be enhanced)
            const result = await this.remindersService.addReminder(userId, text, userName);
            return `Reminder set, ${userName}! I'll notify you about: "${result.task}"`;
        } catch (error) {
            return `I can help you set reminders, ${userName}. Tell me what you'd like to be reminded about and when!`;
        }
    }

    /**
     * Handle image generation requests
     */
    async handleImageGeneration(text, userId, userName) {
        try {
            // Extract prompt from text
            let prompt = text.replace(/generate image|create image|make image|draw|picture of|image of|photo of|illustration|artwork/gi, '').trim();
            
            if (prompt.length < 5) {
                return `I can generate images for you, ${userName}! What would you like me to create?`;
            }

            const result = await this.aiService.generateImage(prompt);
            return `I've created an image for you, ${userName}! Here's your "${prompt}" image.\n\n${result.url || 'Image generation completed - check the generated content!'}`;
        } catch (error) {
            return `I can create images for you, ${userName}! Just describe what you'd like me to generate.`;
        }
    }

    /**
     * Handle code analysis requests
     */
    async handleCodeAnalysis(text, userId, userName) {
        try {
            const result = await this.aiService.analyzeCode(text);
            return `Here's my code analysis, ${userName}:\n\n${result}`;
        } catch (error) {
            return `I can analyze and review code for you, ${userName}. Share the code you'd like me to examine!`;
        }
    }

    /**
     * Handle creative content requests
     */
    async handleCreativeContent(text, userId, userName) {
        try {
            // Determine content type
            let type = 'general';
            if (text.includes('story')) type = 'story';
            else if (text.includes('poem')) type = 'poem';
            else if (text.includes('article')) type = 'article';
            else if (text.includes('social media')) type = 'social';

            const topic = text.replace(/write a|create|story|poem|article|blog post|social media post|creative writing|essay/gi, '').trim();
            
            const result = await this.aiService.generateCreativeContent(type, topic);
            return `Here's your creative content, ${userName}:\n\n${result}`;
        } catch (error) {
            return `I can create stories, poems, articles, and more for you, ${userName}! What would you like me to write?`;
        }
    }

    /**
     * Handle problem solving requests
     */
    async handleProblemSolving(text, userId, userName) {
        try {
            const result = await this.aiService.solveProblem(text);
            return `Here's how I can help, ${userName}:\n\n${result}`;
        } catch (error) {
            return `I'm here to help solve problems and provide guidance, ${userName}! What challenge are you facing?`;
        }
    }

    /**
     * Handle general conversation
     */
    async handleConversation(text, userId, userName) {
        try {
            const response = await this.aiService.generateResponse(text, userName);
            return response;
        } catch (error) {
            return `Hello ${userName}! I'm CS Assistant, your AI companion. I can help with conversations, translations, notes, reminders, image generation, code analysis, and much more. How can I assist you today?`;
        }
    }
}

module.exports = TelegramMessageHandler;