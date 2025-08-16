const DatabaseService = require('./database');
const Logger = require('../utils/logger');

class NotesService {
    constructor() {
        this.database = new DatabaseService();
        this.logger = new Logger();
    }

    /**
     * Add a note for user
     */
    async addNote(userNumber, noteContent) {
        try {
            const note = await this.database.addNote(userNumber, noteContent);
            this.logger.log('Note added', { userNumber, noteId: note.id });
            return note;
        } catch (error) {
            this.logger.error('Failed to add note', { userNumber, error: error.message });
            throw error;
        }
    }

    /**
     * Get all notes for user
     */
    async getNotes(userNumber) {
        try {
            const notes = this.database.getUserNotes(userNumber);
            return notes.sort((a, b) => new Date(b.created) - new Date(a.created));
        } catch (error) {
            this.logger.error('Failed to get notes', { userNumber, error: error.message });
            throw error;
        }
    }

    /**
     * Update a note
     */
    async updateNote(userNumber, noteId, newContent) {
        try {
            const note = await this.database.updateNote(userNumber, noteId, newContent);
            if (note) {
                this.logger.log('Note updated', { userNumber, noteId });
                return note;
            }
            return null;
        } catch (error) {
            this.logger.error('Failed to update note', { userNumber, noteId, error: error.message });
            throw error;
        }
    }

    /**
     * Delete a note
     */
    async deleteNote(userNumber, noteId) {
        try {
            const note = await this.database.deleteNote(userNumber, noteId);
            if (note) {
                this.logger.log('Note deleted', { userNumber, noteId });
                return note;
            }
            return null;
        } catch (error) {
            this.logger.error('Failed to delete note', { userNumber, noteId, error: error.message });
            throw error;
        }
    }

    /**
     * Search notes by content
     */
    async searchNotes(userNumber, searchTerm) {
        try {
            const notes = await this.getNotes(userNumber);
            const searchResults = notes.filter(note => 
                note.content.toLowerCase().includes(searchTerm.toLowerCase())
            );
            
            this.logger.log('Notes searched', { userNumber, searchTerm, results: searchResults.length });
            return searchResults;
        } catch (error) {
            this.logger.error('Failed to search notes', { userNumber, searchTerm, error: error.message });
            throw error;
        }
    }

    /**
     * Format notes for display
     */
    formatNotesDisplay(notes) {
        if (!notes || notes.length === 0) {
            return "📝 You don't have any notes yet. Send me something like 'note: remember to call mom' to create your first note.";
        }

        let response = `📝 *Your Notes* (${notes.length} total):\n\n`;
        
        notes.slice(0, 10).forEach((note, index) => {
            const date = new Date(note.created).toLocaleDateString();
            const preview = note.content.length > 100 
                ? note.content.substring(0, 100) + '...' 
                : note.content;
            
            response += `*${index + 1}.* ${preview}\n`;
            response += `   _Created: ${date} | ID: ${note.id}_\n\n`;
        });

        if (notes.length > 10) {
            response += `_... and ${notes.length - 10} more notes_\n\n`;
        }

        response += `💡 *Commands:*\n`;
        response += `• "note: [your note]" - Add new note\n`;
        response += `• "search notes: [term]" - Search notes\n`;
        response += `• "delete note [ID]" - Delete note\n`;
        response += `• "update note [ID]: [new content]" - Update note`;

        return response;
    }

    /**
     * Check if message is a note command
     */
    isNoteCommand(message) {
        const noteKeywords = [
            'note:', 'add note', 'save note', 'remember this',
            'take note', 'write down', 'save this', 'note that'
        ];

        const lowerMessage = message.toLowerCase();
        return noteKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is asking for notes
     */
    isNotesRequest(message) {
        const notesKeywords = [
            'show notes', 'my notes', 'list notes', 'get notes',
            'view notes', 'see notes', 'all notes'
        ];

        const lowerMessage = message.toLowerCase();
        return notesKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is searching notes
     */
    isNotesSearch(message) {
        const searchKeywords = [
            'search notes', 'find notes', 'look for notes',
            'find note', 'search note'
        ];

        const lowerMessage = message.toLowerCase();
        return searchKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is deleting a note
     */
    isNoteDelete(message) {
        const deleteKeywords = [
            'delete note', 'remove note', 'erase note'
        ];

        const lowerMessage = message.toLowerCase();
        return deleteKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Check if message is updating a note
     */
    isNoteUpdate(message) {
        const updateKeywords = [
            'update note', 'edit note', 'change note', 'modify note'
        ];

        const lowerMessage = message.toLowerCase();
        return updateKeywords.some(keyword => lowerMessage.includes(keyword));
    }

    /**
     * Extract note content from message
     */
    extractNoteContent(message) {
        return message
            .replace(/^(note:|add note|save note|remember this|take note|write down|save this|note that)\s*/i, '')
            .trim();
    }

    /**
     * Extract search term from message
     */
    extractSearchTerm(message) {
        return message
            .replace(/^(search notes?|find notes?|look for notes?)\s*:?\s*/i, '')
            .trim();
    }

    /**
     * Extract note ID from delete/update commands
     */
    extractNoteId(message) {
        const match = message.match(/\b(\d+)\b/);
        return match ? match[1] : null;
    }

    /**
     * Extract update content from message
     */
    extractUpdateContent(message) {
        return message
            .replace(/^(update note|edit note|change note|modify note)\s*\d+\s*:?\s*/i, '')
            .trim();
    }
}

module.exports = NotesService;
