const Logger = require('../utils/logger');
const DatabaseService = require('../services/database');

class OwnerHandler {
    constructor() {
        this.logger = new Logger();
        this.database = new DatabaseService();
    }

    /**
     * Handle owner-specific commands
     */
    async handleOwnerCommand(message, userContext) {
        const lowerMessage = message.toLowerCase();
        const ownerName = process.env.OWNER_NAME || 'Heritage Oladoye';

        // Check for owner-specific commands
        if (lowerMessage.includes('stats') || lowerMessage.includes('statistics')) {
            return await this.getStatistics();
        }

        if (lowerMessage.includes('users') || lowerMessage.includes('user list')) {
            return await this.getUsersList();
        }

        if (lowerMessage.includes('logs') || lowerMessage.includes('system logs')) {
            return await this.getSystemLogs();
        }

        if (lowerMessage.includes('help owner') || lowerMessage.includes('owner commands')) {
            return this.getOwnerHelp();
        }

        if (lowerMessage.includes('broadcast') && lowerMessage.includes('message')) {
            return this.getBroadcastHelp();
        }

        // Special greeting for owner
        if (this.isGreeting(lowerMessage)) {
            return this.getOwnerGreeting(ownerName);
        }

        // No owner command detected
        return null;
    }

    /**
     * Get system statistics
     */
    async getStatistics() {
        try {
            const users = this.database.getAllUsers();
            const now = Date.now();
            const oneDay = 24 * 60 * 60 * 1000;
            const oneWeek = 7 * oneDay;
            const oneMonth = 30 * oneDay;

            const activeToday = users.filter(u => 
                new Date(u.lastActive).getTime() > now - oneDay
            ).length;

            const activeThisWeek = users.filter(u => 
                new Date(u.lastActive).getTime() > now - oneWeek
            ).length;

            const activeThisMonth = users.filter(u => 
                new Date(u.lastActive).getTime() > now - oneMonth
            ).length;

            const totalMessages = users.reduce((sum, user) => 
                sum + (user.messageCount || 0), 0
            );

            const avgMessagesPerUser = users.length > 0 
                ? Math.round(totalMessages / users.length) 
                : 0;

            return `📊 *System Statistics*

👥 *Users:*
• Total Users: ${users.length}
• Active Today: ${activeToday}
• Active This Week: ${activeThisWeek}
• Active This Month: ${activeThisMonth}

💬 *Messages:*
• Total Messages: ${totalMessages}
• Average per User: ${avgMessagesPerUser}

⚡ *System Status:*
• Status: Running
• Uptime: ${this.getUptime()}
• Memory Usage: ${this.getMemoryUsage()}

🕐 *Generated:* ${new Date().toLocaleString()}`;

        } catch (error) {
            this.logger.error('Failed to get statistics', { error: error.message });
            return '❌ Failed to retrieve statistics. Please check the logs.';
        }
    }

    /**
     * Get users list
     */
    async getUsersList() {
        try {
            const users = this.database.getAllUsers();
            
            if (users.length === 0) {
                return '👥 No users found in the database.';
            }

            let response = `👥 *Users List* (${users.length} total):\n\n`;

            // Sort by last active (most recent first)
            const sortedUsers = users
                .sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive))
                .slice(0, 20); // Show top 20

            sortedUsers.forEach((user, index) => {
                const lastActive = new Date(user.lastActive).toLocaleDateString();
                const messageCount = user.messageCount || 0;
                const name = user.name || 'Unknown';

                response += `*${index + 1}.* ${name}\n`;
                response += `   📱 ${user.id.replace(/\D/g, '')}\n`;
                response += `   💬 ${messageCount} messages\n`;
                response += `   🕐 Last: ${lastActive}\n\n`;
            });

            if (users.length > 20) {
                response += `_... and ${users.length - 20} more users_\n`;
            }

            return response;

        } catch (error) {
            this.logger.error('Failed to get users list', { error: error.message });
            return '❌ Failed to retrieve users list. Please check the logs.';
        }
    }

    /**
     * Get system logs (limited)
     */
    async getSystemLogs() {
        try {
            const logStats = await this.logger.getLogStats();
            
            if (!logStats) {
                return '📋 No log file found.';
            }

            return `📋 *System Logs*

📁 *Log File Info:*
• Size: ${logStats.sizeFormatted}
• Created: ${logStats.created.toLocaleString()}
• Last Modified: ${logStats.modified.toLocaleString()}

💡 *Note:* Full log access requires server console access.
Use your hosting platform's log viewer for detailed logs.

🔧 *Log Level:* ${process.env.LOG_LEVEL || 'info'}`;

        } catch (error) {
            this.logger.error('Failed to get system logs', { error: error.message });
            return '❌ Failed to retrieve log information.';
        }
    }

    /**
     * Get owner help commands
     */
    getOwnerHelp() {
        const ownerName = process.env.OWNER_NAME || 'Heritage Oladoye';
        
        return `👨‍💻 *Owner Commands for ${ownerName}*

📊 *Analytics:*
• "stats" or "statistics" - System statistics
• "users" or "user list" - Active users list
• "logs" or "system logs" - Log file information

🔧 *Management:*
• "broadcast message" - Instructions for broadcasting
• "help owner" - This help message

✨ *Special Features:*
• Personalized AI responses
• Priority support
• Advanced analytics
• System monitoring access

💡 *Note:* You have full access to all features plus these admin commands.`;
    }

    /**
     * Get broadcast help
     */
    getBroadcastHelp() {
        return `📢 *Broadcast Message Help*

⚠️ *Broadcasting is not yet implemented* but can be added.

*Planned Features:*
• Send message to all users
• Send to active users only
• Schedule broadcasts
• Message templates

*Example Usage:*
• "broadcast to all: Your message here"
• "broadcast to active: Your message here"

💡 Contact your developer to implement this feature.`;
    }

    /**
     * Get owner greeting
     */
    getOwnerGreeting(ownerName) {
        const greetings = [
            `Hello ${ownerName}! 👨‍💻 Your WhatsApp AI assistant is ready to serve you.`,
            `Welcome back, ${ownerName}! 🌟 How can I help you today?`,
            `Hey ${ownerName}! 🚀 Your AI assistant is at your service.`,
            `Good to see you, ${ownerName}! ✨ What would you like to accomplish today?`,
            `Hello ${ownerName}! 🎯 Your personal AI assistant is ready for action.`
        ];

        const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
        
        return `${randomGreeting}

💡 *Quick Commands:*
• "stats" - System overview
• "users" - User statistics  
• "help owner" - Full command list

Plus all regular features like notes, reminders, translation, image generation, and more!`;
    }

    /**
     * Check if message is a greeting
     */
    isGreeting(message) {
        const greetings = [
            'hello', 'hi', 'hey', 'good morning', 'good afternoon', 
            'good evening', 'greetings', 'what\'s up', 'howdy'
        ];

        return greetings.some(greeting => 
            message.includes(greeting) && message.length < 50
        );
    }

    /**
     * Get system uptime
     */
    getUptime() {
        const uptime = process.uptime();
        const hours = Math.floor(uptime / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    /**
     * Get memory usage
     */
    getMemoryUsage() {
        const used = process.memoryUsage();
        const rss = Math.round(used.rss / 1024 / 1024);
        const heapUsed = Math.round(used.heapUsed / 1024 / 1024);
        
        return `${rss}MB RSS, ${heapUsed}MB Heap`;
    }
}

module.exports = OwnerHandler;
