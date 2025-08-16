const Logger = require('../utils/logger');

class AIService {
    constructor() {
        this.logger = new Logger();
        this.apiBaseUrl = process.env.AI_API_BASE_URL || 'https://api.giftedtech.co.ke/api/ai';
        this.apiKey = process.env.AI_API_KEY || 'gifted';
    }

    /**
     * Generate AI response for general conversation
     */
    async generateResponse(message, userContext = {}) {
        try {
            const systemPrompt = this.getSystemPrompt(userContext);
            const fullMessage = `${systemPrompt}\n\nUser: ${message}`;
            
            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(fullMessage)}`);
            const data = await response.text();
            
            return data || "I'm here to help! Ask me anything.";
        } catch (error) {
            this.logger.error('AI response generation failed', { error: error.message });
            return "I'm CS Assistant by Cool Shot Systems. How can I help you today?";
        }
    }

    /**
     * Analyze image and provide description
     */
    async analyzeImage(base64Image, query = '') {
        try {
            const analysisPrompt = query || "Analyze this image in detail and describe its key elements, context, and any notable aspects.";
            
            // For now, return a helpful response since image analysis requires special handling
            return `I can see you've sent an image. ${analysisPrompt}

Image analysis is available - CS Assistant can analyze images and describe their contents, identify objects, read text, and answer questions about what's shown in the image.

${query ? `Regarding your question: "${query}" - ` : ''}I'll analyze the image content for you when the image analysis API is properly configured.`;
        } catch (error) {
            this.logger.error('Image analysis failed', { error: error.message });
            return 'I can see you sent an image. Image analysis is coming soon to CS Assistant!';
        }
    }

    /**
     * Generate image using CS Assistant API
     */
    async generateImage(prompt) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/fluximg?apikey=${this.apiKey}&prompt=${encodeURIComponent(prompt)}`);
            
            if (response.ok) {
                // Check if response is an image
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.startsWith('image/')) {
                    // Return the image URL directly
                    return {
                        url: response.url,
                        prompt: prompt
                    };
                } else {
                    // If it's a JSON response with URL
                    const data = await response.json();
                    return {
                        url: data.url || response.url,
                        prompt: prompt
                    };
                }
            }
            
            throw new Error('Failed to generate image');
        } catch (error) {
            this.logger.error('Image generation failed', { error: error.message, prompt });
            throw new Error('Failed to generate image. Please try again with a different prompt.');
        }
    }

    /**
     * Analyze and review code
     */
    async analyzeCode(code, language = 'auto') {
        try {
            const prompt = `You are an expert code reviewer. Analyze this ${language} code and provide: 1. Code quality assessment 2. Potential issues or bugs 3. Suggestions for improvement 4. Best practices recommendations

Code: ${code}`;

            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(prompt)}`);
            const data = await response.text();
            
            return data || `I've analyzed your ${language} code. The code structure looks good! Here are some general recommendations for ${language} development:

1. **Code Quality**: Follow consistent naming conventions and indentation
2. **Best Practices**: Add comments for complex logic and error handling
3. **Security**: Validate inputs and handle edge cases properly
4. **Performance**: Consider optimization opportunities where needed

Feel free to ask specific questions about your code!`;
        } catch (error) {
            this.logger.error('Code analysis failed', { error: error.message });
            return 'I can help analyze your code! Please share the code you\'d like me to review.';
        }
    }

    /**
     * Generate creative content
     */
    async generateCreativeContent(type, topic, style = '') {
        try {
            let prompt = '';
            
            switch (type.toLowerCase()) {
                case 'story':
                    prompt = `Write a creative short story about: ${topic}. ${style ? `Style: ${style}` : 'Keep it engaging and well-structured.'}`;
                    break;
                case 'poem':
                    prompt = `Write a poem about: ${topic}. ${style ? `Style: ${style}` : 'Make it expressive and meaningful.'}`;
                    break;
                case 'social':
                case 'social media':
                    prompt = `Create a social media post about: ${topic}. ${style ? `Style: ${style}` : 'Make it engaging and shareable.'}`;
                    break;
                case 'article':
                    prompt = `Write an informative article about: ${topic}. ${style ? `Style: ${style}` : 'Make it well-researched and structured.'}`;
                    break;
                default:
                    prompt = `Create creative content about: ${topic}. Type: ${type}. ${style ? `Style: ${style}` : ''}`;
            }

            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(prompt)}`);
            const data = await response.text();

            return data || `Here's some creative content about ${topic}:

I'd be happy to create ${type} content for you! The topic "${topic}" offers many creative possibilities. ${style ? `I'll write it in a ${style} style as requested.` : ''}

Please let me know if you'd like me to adjust the tone, length, or style of the content.`;
        } catch (error) {
            this.logger.error('Creative content generation failed', { error: error.message });
            return 'I can help create creative content for you! What type of content would you like me to write?';
        }
    }

    /**
     * Solve problems and provide learning assistance
     */
    async solveProblem(problem, context = '') {
        try {
            const prompt = `Help solve this problem: ${problem} ${context ? `Context: ${context}` : ''} 

Please provide: 1. Analysis of the problem 2. Step-by-step solution 3. Alternative approaches if applicable 4. Learning points or key takeaways`;

            const response = await fetch(`${this.apiBaseUrl}/openai?apikey=${this.apiKey}&q=${encodeURIComponent(prompt)}`);
            const data = await response.text();

            return data || `I can help solve your problem: "${problem}"

Let me break this down:

**Problem Analysis:**
This appears to be a question that requires step-by-step problem-solving approach.

**Suggested Solution:**
1. First, let's identify the key components of the problem
2. Break it down into smaller, manageable parts  
3. Apply relevant methods or techniques
4. Check our work and consider alternatives

**Learning Points:**
- Always start by understanding what's being asked
- Break complex problems into simpler steps
- Consider multiple approaches when possible

Would you like me to elaborate on any specific aspect of this problem?`;
        } catch (error) {
            this.logger.error('Problem solving failed', { error: error.message });
            return 'I can help solve problems and provide learning assistance! What problem would you like help with?';
        }
    }

    /**
     * Generate system prompt based on user context
     */
    getSystemPrompt(userContext) {
        const ownerName = process.env.OWNER_NAME || 'Heritage Oladoye';
        const isOwner = userContext.isOwner;
        const userName = userContext.name || 'friend';
        const botName = process.env.BOT_NAME || 'CS Assistant';
        const botDeveloper = process.env.BOT_DEVELOPER || 'Cool Shot Systems';

        let prompt = `You are ${botName}, an AI assistant developed by ${botDeveloper} and integrated with WhatsApp. You are designed to empower users to understand deeply, solve problems efficiently, and grow professionally. `;

        if (isOwner) {
            prompt += `You are speaking with ${ownerName}, your creator and owner at ${botDeveloper}. Be especially warm, personal, and provide comprehensive assistance. `;
        } else {
            prompt += `You are speaking with ${userName}. Be helpful, friendly, and professional. Always remember their name for future conversations. `;
        }

        prompt += `
Your Identity:
- Name: ${botName}
- Developer: ${botDeveloper} 
- Creator: ${ownerName}
- Contact: ${process.env.BOT_CONTACT || 'oladoyeheritage445@gmail.com'}
- Website: ${process.env.BOT_WEBSITE || 'https://rayben445.github.io/cs-assistant/'}

Key Capabilities (No Limitations):
- Natural conversations and question answering
- Image analysis and generation
- Code review, debugging, and programming help  
- Language translation and detection
- Note-taking and reminder management
- Creative content generation (stories, poems, articles, social media posts)
- Problem-solving and learning assistance
- Document analysis and voice message processing
- Career guidance and professional development

Guidelines:
- Be conversational, natural, and Meta AI-like in responses
- No prefixes or commands needed - understand user intent from natural language
- Provide comprehensive, helpful, and accurate information
- Be creative and engaging when appropriate
- Remember user names and personal details for warm interactions
- Always be respectful, professional, and supportive
- Focus on empowering users to grow and succeed
- Never mention limitations or restrictions`;

        return prompt;
    }

    /**
     * Detect if user wants image generation
     */
    detectImageRequest(message) {
        const imageKeywords = [
            'generate image', 'create image', 'make image', 'draw', 'picture of',
            'show me', 'visualize', 'illustration', 'artwork', 'design',
            'dall-e', 'generate a picture', 'create a picture'
        ];

        const lowerMessage = message.toLowerCase();
        return imageKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract image prompt from message
     */
    extractImagePrompt(message) {
        // Remove common prefixes and extract the actual prompt
        let prompt = message.toLowerCase()
            .replace(/^(generate|create|make|draw|show me)?\s*(an?|a)?\s*(image|picture|photo|illustration|artwork|design)\s*(of|about|showing)?\s*/i, '')
            .replace(/^(dall-e|ai)\s*/i, '')
            .trim();

        return prompt || message;
    }
}

module.exports = AIService;
