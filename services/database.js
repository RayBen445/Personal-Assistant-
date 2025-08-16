const fs = require('fs').promises;
const path = require('path');
const Logger = require('../utils/logger');

class DatabaseService {
    constructor() {
        this.logger = new Logger();
        this.dataDir = process.env.DB_PATH || './data';
        this.usersFile = path.join(this.dataDir, 'users.json');
        this.notesFile = path.join(this.dataDir, 'notes.json');
        this.remindersFile = path.join(this.dataDir, 'reminders.json');
        
        this.users = new Map();
        this.notes = new Map();
        this.reminders = new Map();
    }

    /**
     * Initialize database and load existing data
     */
    async initialize() {
        try {
            // Create data directory if it doesn't exist
            await fs.mkdir(this.dataDir, { recursive: true });

            // Load existing data
            await this.loadData();
            
            this.logger.log('Database initialized successfully');
        } catch (error) {
            this.logger.error('Database initialization failed', { error: error.message });
            throw error;
        }
    }

    /**
     * Load data from JSON files
     */
    async loadData() {
        try {
            // Load users
            try {
                const usersData = await fs.readFile(this.usersFile, 'utf8');
                const users = JSON.parse(usersData);
                this.users = new Map(Object.entries(users));
            } catch (error) {
                // File doesn't exist or is empty, start with empty map
                this.users = new Map();
            }

            // Load notes
            try {
                const notesData = await fs.readFile(this.notesFile, 'utf8');
                const notes = JSON.parse(notesData);
                this.notes = new Map(Object.entries(notes));
            } catch (error) {
                this.notes = new Map();
            }

            // Load reminders
            try {
                const remindersData = await fs.readFile(this.remindersFile, 'utf8');
                const reminders = JSON.parse(remindersData);
                this.reminders = new Map(Object.entries(reminders));
            } catch (error) {
                this.reminders = new Map();
            }

            this.logger.log('Data loaded', {
                users: this.users.size,
                notes: this.notes.size,
                reminders: this.reminders.size
            });
        } catch (error) {
            this.logger.error('Failed to load data', { error: error.message });
            throw error;
        }
    }

    /**
     * Save data to JSON files
     */
    async saveData() {
        try {
            // Save users
            const usersObj = Object.fromEntries(this.users);
            await fs.writeFile(this.usersFile, JSON.stringify(usersObj, null, 2));

            // Save notes
            const notesObj = Object.fromEntries(this.notes);
            await fs.writeFile(this.notesFile, JSON.stringify(notesObj, null, 2));

            // Save reminders
            const remindersObj = Object.fromEntries(this.reminders);
            await fs.writeFile(this.remindersFile, JSON.stringify(remindersObj, null, 2));

            this.logger.log('Data saved successfully');
        } catch (error) {
            this.logger.error('Failed to save data', { error: error.message });
            throw error;
        }
    }

    /**
     * Get or create user profile
     */
    async getUser(number) {
        const userId = this.normalizeNumber(number);
        
        if (!this.users.has(userId)) {
            const newUser = {
                id: userId,
                name: '',
                firstSeen: new Date().toISOString(),
                lastActive: new Date().toISOString(),
                messageCount: 0,
                preferences: {},
                context: {}
            };
            this.users.set(userId, newUser);
            await this.saveData();
        }

        return this.users.get(userId);
    }

    /**
     * Update user information
     */
    async updateUser(number, updates) {
        const userId = this.normalizeNumber(number);
        const user = await this.getUser(userId);
        
        Object.assign(user, updates, {
            lastActive: new Date().toISOString()
        });
        
        this.users.set(userId, user);
        await this.saveData();
        
        return user;
    }

    /**
     * Increment user message count
     */
    async incrementMessageCount(number) {
        const user = await this.getUser(number);
        user.messageCount = (user.messageCount || 0) + 1;
        user.lastActive = new Date().toISOString();
        
        this.users.set(user.id, user);
        await this.saveData();
        
        return user;
    }

    /**
     * Get all users
     */
    getAllUsers() {
        return Array.from(this.users.values());
    }

    /**
     * Get user notes
     */
    getUserNotes(number) {
        const userId = this.normalizeNumber(number);
        return this.notes.get(userId) || [];
    }

    /**
     * Add note for user
     */
    async addNote(number, note) {
        const userId = this.normalizeNumber(number);
        const userNotes = this.getUserNotes(userId);
        
        const newNote = {
            id: Date.now().toString(),
            content: note,
            created: new Date().toISOString(),
            updated: new Date().toISOString()
        };
        
        userNotes.push(newNote);
        this.notes.set(userId, userNotes);
        await this.saveData();
        
        return newNote;
    }

    /**
     * Update note
     */
    async updateNote(number, noteId, content) {
        const userId = this.normalizeNumber(number);
        const userNotes = this.getUserNotes(userId);
        
        const note = userNotes.find(n => n.id === noteId);
        if (note) {
            note.content = content;
            note.updated = new Date().toISOString();
            this.notes.set(userId, userNotes);
            await this.saveData();
            return note;
        }
        
        return null;
    }

    /**
     * Delete note
     */
    async deleteNote(number, noteId) {
        const userId = this.normalizeNumber(number);
        const userNotes = this.getUserNotes(userId);
        
        const index = userNotes.findIndex(n => n.id === noteId);
        if (index !== -1) {
            const deleted = userNotes.splice(index, 1)[0];
            this.notes.set(userId, userNotes);
            await this.saveData();
            return deleted;
        }
        
        return null;
    }

    /**
     * Get user reminders
     */
    getUserReminders(number) {
        const userId = this.normalizeNumber(number);
        return this.reminders.get(userId) || [];
    }

    /**
     * Add reminder for user
     */
    async addReminder(number, content, dueDate) {
        const userId = this.normalizeNumber(number);
        const userReminders = this.getUserReminders(userId);
        
        const reminder = {
            id: Date.now().toString(),
            content,
            dueDate: dueDate.toISOString(),
            created: new Date().toISOString(),
            completed: false
        };
        
        userReminders.push(reminder);
        this.reminders.set(userId, userReminders);
        await this.saveData();
        
        return reminder;
    }

    /**
     * Complete reminder
     */
    async completeReminder(number, reminderId) {
        const userId = this.normalizeNumber(number);
        const userReminders = this.getUserReminders(userId);
        
        const reminder = userReminders.find(r => r.id === reminderId);
        if (reminder) {
            reminder.completed = true;
            reminder.completedAt = new Date().toISOString();
            this.reminders.set(userId, userReminders);
            await this.saveData();
            return reminder;
        }
        
        return null;
    }

    /**
     * Get due reminders
     */
    getDueReminders() {
        const now = new Date();
        const dueReminders = [];
        
        for (const [userId, reminders] of this.reminders.entries()) {
            for (const reminder of reminders) {
                if (!reminder.completed && new Date(reminder.dueDate) <= now) {
                    dueReminders.push({
                        userId,
                        reminder
                    });
                }
            }
        }
        
        return dueReminders;
    }

    /**
     * Normalize phone number for consistent storage
     */
    normalizeNumber(number) {
        return number.replace(/\D/g, '').replace(/^1/, '');
    }
}

module.exports = DatabaseService;
