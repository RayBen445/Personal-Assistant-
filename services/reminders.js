const DatabaseService = require('./database');
const Logger = require('../utils/logger');
const cron = require('node-cron');

class RemindersService {
    constructor() {
        this.database = new DatabaseService();
        this.logger = new Logger();
        this.activeReminders = new Map();
        this.cronJob = null;
        this.reminderCallbacks = new Map();
    }

    /**
     * Initialize reminder service
     */
    async initialize() {
        await this.database.initialize();
        this.startReminderChecker();
        this.logger.log('Reminders service initialized');
    }

    /**
     * Add reminder callback for sending messages
     */
    setReminderCallback(callback) {
        this.reminderCallback = callback;
    }

    /**
     * Start cron job to check for due reminders
     */
    startReminderChecker() {
        // Check every minute for due reminders
        this.cronJob = cron.schedule('* * * * *', async () => {
            await this.checkDueReminders();
        }, {
            scheduled: false
        });

        this.cronJob.start();
        this.logger.log('Reminder checker started');
    }

    /**
     * Stop reminder checker
     */
    stopReminderChecker() {
        if (this.cronJob) {
            this.cronJob.stop();
            this.logger.log('Reminder checker stopped');
        }
    }

    /**
     * Add a reminder for user
     */
    async addReminder(userNumber, content, dueDate) {
        try {
            const reminder = await this.database.addReminder(userNumber, content, dueDate);
            this.logger.log('Reminder added', { userNumber, reminderId: reminder.id, dueDate });
            return reminder;
        } catch (error) {
            this.logger.error('Failed to add reminder', { userNumber, error: error.message });
            throw error;
        }
    }

    /**
     * Get all reminders for user
     */
    async getReminders(userNumber) {
        try {
            const reminders = this.database.getUserReminders(userNumber);
            return reminders
                .filter(r => !r.completed)
                .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        } catch (error) {
            this.logger.error('Failed to get reminders', { userNumber, error: error.message });
            throw error;
        }
    }

    /**
     * Complete a reminder
     */
    async completeReminder(userNumber, reminderId) {
        try {
            const reminder = await this.database.completeReminder(userNumber, reminderId);
            if (reminder) {
                this.logger.log('Reminder completed', { userNumber, reminderId });
                return reminder;
            }
            return null;
        } catch (error) {
            this.logger.error('Failed to complete reminder', { userNumber, reminderId, error: error.message });
            throw error;
        }
    }

    /**
     * Check for due reminders and send notifications
     */
    async checkDueReminders() {
        try {
            const dueReminders = this.database.getDueReminders();
            
            for (const { userId, reminder } of dueReminders) {
                if (!this.activeReminders.has(reminder.id)) {
                    this.activeReminders.set(reminder.id, true);
                    
                    if (this.reminderCallback) {
                        await this.reminderCallback(userId, reminder);
                    }
                    
                    // Mark as completed after sending
                    await this.database.completeReminder(userId, reminder.id);
                    this.activeReminders.delete(reminder.id);
                }
            }
        } catch (error) {
            this.logger.error('Error checking due reminders', { error: error.message });
        }
    }

    /**
     * Parse date/time from natural language
     */
    parseDateTime(text) {
        const now = new Date();
        const lowerText = text.toLowerCase();

        // Handle "in X minutes/hours/days"
        const inMatch = lowerText.match(/in (\d+) (minute|hour|day)s?/);
        if (inMatch) {
            const amount = parseInt(inMatch[1]);
            const unit = inMatch[2];
            const dueDate = new Date(now);
            
            switch (unit) {
                case 'minute':
                    dueDate.setMinutes(dueDate.getMinutes() + amount);
                    break;
                case 'hour':
                    dueDate.setHours(dueDate.getHours() + amount);
                    break;
                case 'day':
                    dueDate.setDate(dueDate.getDate() + amount);
                    break;
            }
            
            return dueDate;
        }

        // Handle "tomorrow at X"
        if (lowerText.includes('tomorrow')) {
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const timeMatch = lowerText.match(/at (\d{1,2}):?(\d{2})?\s*(am|pm)?/);
            if (timeMatch) {
                let hours = parseInt(timeMatch[1]);
                const minutes = parseInt(timeMatch[2] || '0');
                const period = timeMatch[3];
                
                if (period === 'pm' && hours !== 12) hours += 12;
                if (period === 'am' && hours === 12) hours = 0;
                
                tomorrow.setHours(hours, minutes, 0, 0);
                return tomorrow;
            }
            
            tomorrow.setHours(9, 0, 0, 0); // Default to 9 AM
            return tomorrow;
        }

        // Handle "next week/month"
        if (lowerText.includes('next week')) {
            const nextWeek = new Date(now);
            nextWeek.setDate(nextWeek.getDate() + 7);
            nextWeek.setHours(9, 0, 0, 0);
            return nextWeek;
        }

        if (lowerText.includes('next month')) {
            const nextMonth = new Date(now);
            nextMonth.setMonth(nextMonth.getMonth() + 1);
            nextMonth.setHours(9, 0, 0, 0);
            return nextMonth;
        }

        // Handle specific times today
        const timeMatch = lowerText.match(/at (\d{1,2}):?(\d{2})?\s*(am|pm)?/);
        if (timeMatch) {
            let hours = parseInt(timeMatch[1]);
            const minutes = parseInt(timeMatch[2] || '0');
            const period = timeMatch[3];
            
            if (period === 'pm' && hours !== 12) hours += 12;
            if (period === 'am' && hours === 12) hours = 0;
            
            const today = new Date(now);
            today.setHours(hours, minutes, 0, 0);
            
            // If time has passed today, schedule for tomorrow
            if (today <= now) {
                today.setDate(today.getDate() + 1);
            }
            
            return today;
        }

        // Default: 1 hour from now
        const defaultTime = new Date(now);
        defaultTime.setHours(defaultTime.getHours() + 1);
        return defaultTime;
    }

    /**
     * Format reminders for display
     */
    formatRemindersDisplay(reminders) {
        if (!reminders || reminders.length === 0) {
            return "⏰ You don't have any active reminders.\n\n💡 Create one by saying something like:\n• 'Remind me to call mom in 2 hours'\n• 'Set reminder for meeting tomorrow at 3pm'\n• 'Remind me to take medicine in 30 minutes'";
        }

        let response = `⏰ *Your Active Reminders* (${reminders.length} total):\n\n`;
        
        reminders.slice(0, 10).forEach((reminder, index) => {
            const dueDate = new Date(reminder.dueDate);
            const now = new Date();
            const isOverdue = dueDate < now;
            const timeUntil = this.getTimeUntil(dueDate);
            
            response += `*${index + 1}.* ${reminder.content}\n`;
            response += `   📅 ${dueDate.toLocaleString()}`;
            
            if (isOverdue) {
                response += ` ⚠️ *OVERDUE*\n`;
            } else {
                response += ` (${timeUntil})\n`;
            }
            
            response += `   _ID: ${reminder.id}_\n\n`;
        });

        if (reminders.length > 10) {
            response += `_... and ${reminders.length - 10} more reminders_\n\n`;
        }

        response += `💡 *Commands:*\n`;
        response += `• "Remind me to [task] in [time]" - Set reminder\n`;
        response += `• "Complete reminder [ID]" - Mark as done\n`;
        response += `• "Show reminders" - View all reminders`;

        return response;
    }

    /**
     * Get time until due date
     */
    getTimeUntil(dueDate) {
        const now = new Date();
        const diff = dueDate - now;
        
        if (diff < 0) return 'overdue';
        
        const minutes = Math.floor(diff / (1000 * 60));
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `in ${days} day${days > 1 ? 's' : ''}`;
        if (hours > 0) return `in ${hours} hour${hours > 1 ? 's' : ''}`;
        if (minutes > 0) return `in ${minutes} minute${minutes > 1 ? 's' : ''}`;
        
        return 'very soon';
    }

    /**
     * Check if message is a reminder command
     */
    isReminderCommand(message) {
        const reminderKeywords = [
            'remind me', 'set reminder', 'reminder for', 'remind me to',
            'set a reminder', 'create reminder', 'add reminder'
        ];

        const lowerMessage = message.toLowerCase();
        return reminderKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is asking for reminders
     */
    isRemindersRequest(message) {
        const remindersKeywords = [
            'show reminders', 'my reminders', 'list reminders', 'get reminders',
            'view reminders', 'see reminders', 'all reminders'
        ];

        const lowerMessage = message.toLowerCase();
        return remindersKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is completing a reminder
     */
    isReminderComplete(message) {
        const completeKeywords = [
            'complete reminder', 'done reminder', 'finish reminder',
            'mark reminder done', 'reminder done'
        ];

        const lowerMessage = message.toLowerCase();
        return completeKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract reminder content and time
     */
    extractReminderInfo(message) {
        let content = message
            .replace(/^(remind me|set reminder|reminder for|remind me to|set a reminder|create reminder|add reminder)\s*/i, '')
            .trim();

        // Extract time information
        const timePatterns = [
            /\s+(in \d+ (?:minute|hour|day)s?)/i,
            /\s+(tomorrow(?:\s+at\s+\d{1,2}:?\d{2}?\s*(?:am|pm)?)?)/i,
            /\s+(at \d{1,2}:?\d{2}?\s*(?:am|pm)?)/i,
            /\s+(next (?:week|month))/i
        ];

        let timeText = '';
        for (const pattern of timePatterns) {
            const match = content.match(pattern);
            if (match) {
                timeText = match[1].trim();
                content = content.replace(pattern, '').trim();
                break;
            }
        }

        return {
            content: content || 'Reminder',
            timeText: timeText || 'in 1 hour'
        };
    }

    /**
     * Extract reminder ID from complete command
     */
    extractReminderId(message) {
        const match = message.match(/\b(\d+)\b/);
        return match ? match[1] : null;
    }
}

module.exports = RemindersService;
