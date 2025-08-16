const Logger = require('../utils/logger');

class TranslationService {
    constructor() {
        this.logger = new Logger();
        this.apiBaseUrl = process.env.AI_API_BASE_URL || 'https://api.giftedtech.co.ke/api/ai';
        this.apiKey = process.env.AI_API_KEY || 'gifted';
    }

    /**
     * Translate text to specified language
     */
    async translateText(text, targetLanguage, sourceLanguage = 'auto') {
        try {
            const prompt = sourceLanguage === 'auto' 
                ? `Translate the following text to ${targetLanguage}. If the text is already in ${targetLanguage}, just return it as is: ${text}`
                : `Translate the following text from ${sourceLanguage} to ${targetLanguage}: ${text}`;

            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(prompt)}`);
            const data = await response.text();

            return data.trim() || text;
        } catch (error) {
            this.logger.error('Translation failed', { error: error.message, text, targetLanguage });
            return text; // Return original text if translation fails
        }
    }

    /**
     * Detect language of text
     */
    async detectLanguage(text) {
        try {
            const prompt = `Detect the language of the following text and respond with just the language name: ${text}`;

            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(prompt)}`);
            const data = await response.text();

            return data.trim() || 'Unknown';
        } catch (error) {
            this.logger.error('Language detection failed', { error: error.message, text });
            return 'Unknown';
        }
    }

    /**
     * Get supported languages list
     */
    getSupportedLanguages() {
        return [
            'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
            'Chinese', 'Japanese', 'Korean', 'Arabic', 'Russian', 'Hindi',
            'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Polish',
            'Turkish', 'Greek', 'Hebrew', 'Thai', 'Vietnamese', 'Indonesian',
            'Malay', 'Tagalog', 'Swahili', 'Yoruba', 'Igbo', 'Hausa'
        ];
    }

    /**
     * Check if translation is requested in message
     */
    isTranslationRequest(message) {
        const translationKeywords = [
            'translate', 'translation', 'translate to', 'convert to',
            'in english', 'in spanish', 'in french', 'in german',
            'what does this mean', 'what language is this'
        ];

        const lowerMessage = message.toLowerCase();
        return translationKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract translation target from message
     */
    extractTranslationTarget(message) {
        const lowerMessage = message.toLowerCase();
        const supportedLanguages = this.getSupportedLanguages().map(lang => lang.toLowerCase());
        
        for (const language of supportedLanguages) {
            if (lowerMessage.includes(`to ${language}`) || lowerMessage.includes(`in ${language}`)) {
                return language.charAt(0).toUpperCase() + language.slice(1);
            }
        }

        // Default to English if no specific language is found
        return 'English';
    }

    /**
     * Extract text to translate from message
     */
    extractTextToTranslate(message) {
        // Remove translation commands and extract the actual text
        let text = message
            .replace(/^(translate|convert|what does|what language is)\s*/i, '')
            .replace(/\s*(to|in)\s+(english|spanish|french|german|chinese|japanese|korean|arabic|russian|hindi|dutch|swedish|norwegian|danish|finnish|polish|turkish|greek|hebrew|thai|vietnamese|indonesian|malay|tagalog|swahili|yoruba|igbo|hausa)\s*$/i, '')
            .replace(/\s*(mean|say)\s*$/i, '')
            .replace(/^this\s*/i, '')
            .trim();

        // Remove quotes if present
        text = text.replace(/^["']|["']$/g, '');

        return text || message;
    }
}

module.exports = TranslationService;
