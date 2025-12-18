// Frontend Database Integration Example
// Replace this with your actual frontend implementation

class DatabaseAPI {
    constructor(apiBase = '/api') {
        this.apiBase = apiBase;
        this.cache = new Map();
        this.cacheTimeout = 30000; // 30 seconds
    }

    // Generic request wrapper with error handling
    async makeRequest(endpoint, options = {}) {
        const url = `${this.apiBase}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`API request failed: ${endpoint}`, error);
            throw error;
        }
    }

    // Get all messages with caching
    async getMessages(useCache = true) {
        const cacheKey = 'messages';
        const cached = this.cache.get(cacheKey);

        if (useCache && cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }

        const result = await this.makeRequest('/messages');

        if (result.success) {
            this.cache.set(cacheKey, {
                data: result.data,
                timestamp: Date.now()
            });
            return result.data;
        } else {
            throw new Error(result.error);
        }
    }

    // Create new message
    async createMessage(messageData) {
        // Validate required fields
        const required = ['name', 'content', 'mood'];
        for (const field of required) {
            if (!messageData[field]) {
                throw new Error(`Missing required field: ${field}`);
            }
        }

        const result = await this.makeRequest('/messages', {
            method: 'POST',
            body: JSON.stringify({
                name: messageData.name.trim(),
                content: messageData.content.trim(),
                mood: messageData.mood.trim()
            })
        });

        if (result.success) {
            // Clear cache after successful creation
            this.cache.delete('messages');
            return result.data;
        } else {
            throw new Error(result.error);
        }
    }

    // Initialize database (admin function)
    async initializeDatabase() {
        const result = await this.makeRequest('/init-db', {
            method: 'POST',
            body: JSON.stringify({})
        });

        if (result.success) {
            return result.setup;
        } else {
            throw new Error(result.error);
        }
    }

    // Clear all messages (admin function)
    async clearAllMessages() {
        const result = await this.makeRequest('/messages', {
            method: 'DELETE'
        });

        if (result.success) {
            this.cache.delete('messages');
            return result;
        } else {
            throw new Error(result.error);
        }
    }

    // Real-time message updates (polling)
    startRealtimeUpdates(callback, interval = 30000) {
        const update = async () => {
            try {
                const messages = await this.getMessages(false); // Don't use cache for real-time
                callback(messages);
            } catch (error) {
                console.error('Real-time update failed:', error);
            }
        };

        // Initial load
        update();

        // Set up interval
        return setInterval(update, interval);
    }

    // Search messages locally (client-side filtering)
    searchMessages(messages, searchTerm, moodFilter = null) {
        let filtered = messages;

        // Apply search term
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(msg =>
                msg.name.toLowerCase().includes(term) ||
                msg.content.toLowerCase().includes(term)
            );
        }

        // Apply mood filter
        if (moodFilter) {
            filtered = filtered.filter(msg => msg.mood === moodFilter);
        }

        return filtered;
    }

    // Get statistics
    getStatistics(messages) {
        if (!messages || messages.length === 0) {
            return {
                total: 0,
                byMood: {},
                recent: 0
            };
        }

        const stats = {
            total: messages.length,
            byMood: {},
            recent: 0
        };

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        messages.forEach(msg => {
            // Count by mood
            stats.byMood[msg.mood] = (stats.byMood[msg.mood] || 0) + 1;

            // Count recent messages
            const msgDate = new Date(msg.timestamp || msg.created_at);
            if (msgDate > oneWeekAgo) {
                stats.recent++;
            }
        });

        return stats;
    }
}

// Usage Example:
class MessageBoard {
    constructor() {
        this.api = new DatabaseAPI();
        this.messages = [];
        this.isInitialized = false;
        this.init();
    }

    async init() {
        try {
            // Try to load existing messages
            this.messages = await this.api.getMessages();
            this.isInitialized = true;
            this.render();
        } catch (error) {
            console.error('Failed to load messages:', error);
            this.showError('Failed to connect to database');
        }

        // Start real-time updates
        this.api.startRealtimeUpdates((newMessages) => {
            this.messages = newMessages;
            this.render();
        });
    }

    async postMessage(data) {
        try {
            this.showLoading(true);
            const newMessage = await this.api.createMessage(data);
            this.messages.unshift(newMessage);
            this.render();
            this.showSuccess('Message posted successfully!');
        } catch (error) {
            console.error('Failed to post message:', error);
            this.showError('Failed to post message. Please try again.');
        } finally {
            this.showLoading(false);
        }
    }

    render() {
        // Your rendering logic here
        console.log(`Rendering ${this.messages.length} messages`);
    }

    showLoading(show) {
        // Show/hide loading indicator
    }

    showError(message) {
        // Show error message
        alert(message);
    }

    showSuccess(message) {
        // Show success message
        console.log(message);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.messageBoard = new MessageBoard();
});

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DatabaseAPI, MessageBoard };
}