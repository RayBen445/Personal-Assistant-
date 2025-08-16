const fs = require('fs').promises;
const path = require('path');

class Logger {
    constructor() {
        this.logLevel = process.env.LOG_LEVEL || 'info';
        this.logFile = process.env.LOG_FILE || './logs/app.log';
        this.levels = {
            error: 0,
            warn: 1,
            info: 2,
            debug: 3
        };
        
        this.initializeLogger();
    }

    /**
     * Initialize logger and create log directory
     */
    async initializeLogger() {
        try {
            const logDir = path.dirname(this.logFile);
            await fs.mkdir(logDir, { recursive: true });
        } catch (error) {
            console.error('Failed to create log directory:', error);
        }
    }

    /**
     * Check if level should be logged
     */
    shouldLog(level) {
        return this.levels[level] <= this.levels[this.logLevel];
    }

    /**
     * Format log message
     */
    formatMessage(level, message, meta = {}) {
        const timestamp = new Date().toISOString();
        const metaString = Object.keys(meta).length > 0 ? ` | ${JSON.stringify(meta)}` : '';
        return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaString}`;
    }

    /**
     * Write log to file
     */
    async writeToFile(message) {
        try {
            await fs.appendFile(this.logFile, message + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error);
        }
    }

    /**
     * Log error message
     */
    async error(message, meta = {}) {
        if (!this.shouldLog('error')) return;
        
        const formattedMessage = this.formatMessage('error', message, meta);
        console.error(formattedMessage);
        await this.writeToFile(formattedMessage);
    }

    /**
     * Log warning message
     */
    async warn(message, meta = {}) {
        if (!this.shouldLog('warn')) return;
        
        const formattedMessage = this.formatMessage('warn', message, meta);
        console.warn(formattedMessage);
        await this.writeToFile(formattedMessage);
    }

    /**
     * Log info message
     */
    async log(message, meta = {}) {
        if (!this.shouldLog('info')) return;
        
        const formattedMessage = this.formatMessage('info', message, meta);
        console.log(formattedMessage);
        await this.writeToFile(formattedMessage);
    }

    /**
     * Log debug message
     */
    async debug(message, meta = {}) {
        if (!this.shouldLog('debug')) return;
        
        const formattedMessage = this.formatMessage('debug', message, meta);
        console.log(formattedMessage);
        await this.writeToFile(formattedMessage);
    }

    /**
     * Log request/response for API calls
     */
    async logRequest(method, url, status, duration, meta = {}) {
        const message = `${method} ${url} ${status} - ${duration}ms`;
        await this.log(message, meta);
    }

    /**
     * Log user activity
     */
    async logUserActivity(userNumber, action, meta = {}) {
        const message = `User ${userNumber} - ${action}`;
        await this.log(message, meta);
    }

    /**
     * Log system events
     */
    async logSystem(event, meta = {}) {
        const message = `System - ${event}`;
        await this.log(message, meta);
    }

    /**
     * Clear old logs (keep last 30 days)
     */
    async clearOldLogs() {
        try {
            const logDir = path.dirname(this.logFile);
            const files = await fs.readdir(logDir);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            for (const file of files) {
                const filePath = path.join(logDir, file);
                const stats = await fs.stat(filePath);
                
                if (stats.mtime < thirtyDaysAgo) {
                    await fs.unlink(filePath);
                    console.log(`Deleted old log file: ${file}`);
                }
            }
        } catch (error) {
            console.error('Failed to clear old logs:', error);
        }
    }

    /**
     * Get log statistics
     */
    async getLogStats() {
        try {
            const stats = await fs.stat(this.logFile);
            return {
                size: stats.size,
                created: stats.birthtime,
                modified: stats.mtime,
                sizeFormatted: this.formatFileSize(stats.size)
            };
        } catch (error) {
            return null;
        }
    }

    /**
     * Format file size
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

module.exports = Logger;
