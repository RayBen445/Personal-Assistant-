const path = require('path');
const fs = require('fs').promises;
const mime = require('mime-types');

class Helpers {
    /**
     * Check if file exists
     */
    static async fileExists(filePath) {
        try {
            await fs.access(filePath);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Create directory if it doesn't exist
     */
    static async ensureDirectory(dirPath) {
        try {
            await fs.mkdir(dirPath, { recursive: true });
            return true;
        } catch (error) {
            console.error('Failed to create directory:', error);
            return false;
        }
    }

    /**
     * Get file extension from mimetype
     */
    static getExtensionFromMime(mimetype) {
        return mime.extension(mimetype) || 'bin';
    }

    /**
     * Get mimetype from filename
     */
    static getMimeFromFilename(filename) {
        return mime.lookup(filename) || 'application/octet-stream';
    }

    /**
     * Format file size
     */
    static formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    /**
     * Validate phone number format
     */
    static validatePhoneNumber(number) {
        const cleanNumber = number.replace(/\D/g, '');
        return cleanNumber.length >= 10 && cleanNumber.length <= 15;
    }

    /**
     * Format phone number for display
     */
    static formatPhoneNumber(number) {
        const cleanNumber = number.replace(/\D/g, '');
        if (cleanNumber.length === 11 && cleanNumber.startsWith('1')) {
            return `+1 (${cleanNumber.slice(1, 4)}) ${cleanNumber.slice(4, 7)}-${cleanNumber.slice(7)}`;
        }
        return `+${cleanNumber}`;
    }

    /**
     * Truncate text to specified length
     */
    static truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    /**
     * Clean text for safe display
     */
    static cleanText(text) {
        return text
            .replace(/[<>]/g, '') // Remove potential HTML
            .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
            .trim();
    }

    /**
     * Generate random ID
     */
    static generateId(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    /**
     * Parse time duration from text
     */
    static parseDuration(text) {
        const matches = text.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?/i);
        if (!matches) return 0;
        
        const amount = parseInt(matches[1]);
        const unit = matches[2].toLowerCase();
        
        const multipliers = {
            second: 1000,
            minute: 60 * 1000,
            hour: 60 * 60 * 1000,
            day: 24 * 60 * 60 * 1000,
            week: 7 * 24 * 60 * 60 * 1000,
            month: 30 * 24 * 60 * 60 * 1000,
            year: 365 * 24 * 60 * 60 * 1000
        };
        
        return amount * (multipliers[unit] || 0);
    }

    /**
     * Format duration to human readable
     */
    static formatDuration(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `${days} day${days > 1 ? 's' : ''}`;
        if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
        if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''}`;
        return `${seconds} second${seconds > 1 ? 's' : ''}`;
    }

    /**
     * Check if text contains code
     */
    static isCodeText(text) {
        const codeIndicators = [
            /```/, // Code blocks
            /`[^`]+`/, // Inline code
            /function\s+\w+\s*\(/, // Function definitions
            /class\s+\w+/, // Class definitions
            /import\s+.+from/, // Import statements
            /const\s+\w+\s*=/, // Variable declarations
            /def\s+\w+\s*\(/, // Python functions
            /public\s+class/, // Java classes
            /<\/?[a-z][\s\S]*>/i, // HTML tags
            /\{\s*"[\w\s]*"\s*:/, // JSON objects
            /SELECT\s+.+FROM/i, // SQL queries
            /\$\w+\s*=/, // PHP variables
            /console\.log\(/, // Console logs
            /print\(/, // Print statements
        ];
        
        return codeIndicators.some(pattern => pattern.test(text));
    }

    /**
     * Extract code language from text
     */
    static detectCodeLanguage(text) {
        const languagePatterns = {
            javascript: [/function\s+\w+/, /const\s+\w+\s*=/, /let\s+\w+/, /var\s+\w+/, /console\.log/, /require\(/],
            python: [/def\s+\w+\s*\(/, /import\s+\w+/, /from\s+\w+\s+import/, /print\(/, /if\s+__name__\s*==\s*['"]__main__['"]/],
            java: [/public\s+class/, /public\s+static\s+void\s+main/, /System\.out\.println/, /private\s+\w+/, /public\s+\w+/],
            html: [/<\/?html>/i, /<\/?head>/i, /<\/?body>/i, /<\/?div>/i, /<\/?p>/i],
            css: [/\w+\s*\{[^}]*\}/, /\.\w+\s*\{/, /#\w+\s*\{/, /@media/],
            sql: [/SELECT\s+/i, /INSERT\s+INTO/i, /UPDATE\s+/i, /DELETE\s+FROM/i, /CREATE\s+TABLE/i],
            php: [/<\?php/, /\$\w+\s*=/, /echo\s+/, /function\s+\w+\s*\(/],
            json: [/^\s*\{[\s\S]*\}\s*$/, /^\s*\[[\s\S]*\]\s*$/],
            xml: [/<\?xml/, /<\w+[^>]*>[\s\S]*<\/\w+>/]
        };

        for (const [language, patterns] of Object.entries(languagePatterns)) {
            if (patterns.some(pattern => pattern.test(text))) {
                return language;
            }
        }

        return 'auto';
    }

    /**
     * Escape markdown characters
     */
    static escapeMarkdown(text) {
        return text.replace(/[*_`~\\]/g, '\\$&');
    }

    /**
     * Convert base64 to buffer
     */
    static base64ToBuffer(base64String) {
        return Buffer.from(base64String, 'base64');
    }

    /**
     * Convert buffer to base64
     */
    static bufferToBase64(buffer) {
        return buffer.toString('base64');
    }

    /**
     * Check if string is valid JSON
     */
    static isValidJSON(str) {
        try {
            JSON.parse(str);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Retry function with exponential backoff
     */
    static async retry(fn, maxAttempts = 3, delay = 1000) {
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                return await fn();
            } catch (error) {
                if (attempt === maxAttempts) throw error;
                
                const waitTime = delay * Math.pow(2, attempt - 1);
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }

    /**
     * Get current timestamp
     */
    static getCurrentTimestamp() {
        return new Date().toISOString();
    }

    /**
     * Format timestamp for display
     */
    static formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    /**
     * Check if URL is valid
     */
    static isValidURL(string) {
        try {
            new URL(string);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * Sleep for specified milliseconds
     */
    static sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = Helpers;
