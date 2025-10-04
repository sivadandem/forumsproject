// API Configuration and Utilities
class API {
    constructor() {
        this.baseURL = 'http://localhost:5000/api';
        this.token = localStorage.getItem('authToken');
    }

    // Set authentication token
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('authToken', token);
        } else {
            localStorage.removeItem('authToken');
        }
    }

    // Get authentication headers
    getHeaders(includeAuth = true) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (includeAuth && this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            headers: {
                ...this.getHeaders(options.auth !== false),
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // GET request
    async get(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'GET' });
    }

    // POST request
    async post(endpoint, data, options = {}) {
        return this.request(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // PUT request
    async put(endpoint, data, options = {}) {
        return this.request(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    // DELETE request
    async delete(endpoint, options = {}) {
        return this.request(endpoint, { ...options, method: 'DELETE' });
    }

    // POST with FormData (for file uploads)
    async postFormData(endpoint, formData, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            ...options,
            method: 'POST',
            body: formData,
            headers: {
                ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP error! status: ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Authentication methods
    async register(userData) {
        return this.post('/auth/register', userData, { auth: false });
    }

    async login(credentials) {
        return this.post('/auth/login', credentials, { auth: false });
    }

    // Posts methods
    async getPosts(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = `/posts${queryString ? `?${queryString}` : ''}`;
        return this.get(endpoint, { auth: false });
    }

    async getPost(id) {
        return this.get(`/posts/${id}`, { auth: false });
    }

    async createPost(postData) {
        if (postData instanceof FormData) {
            return this.postFormData('/posts', postData);
        }
        return this.post('/posts', postData);
    }

    async updatePost(id, postData) {
        return this.put(`/posts/${id}`, postData);
    }

    async deletePost(id) {
        return this.delete(`/posts/${id}`);
    }

    async votePost(id, voteType) {
        return this.post(`/posts/${id}/vote`, { voteType });
    }

    async getTrendingPosts(limit = 10) {
        return this.get(`/posts/trending?limit=${limit}`, { auth: false });
    }

    // Replies methods
    async getReplies(postId) {
        return this.get(`/posts/${postId}/replies`, { auth: false });
    }

    async createReply(postId, replyData) {
        return this.post(`/posts/${postId}/replies`, replyData);
    }

    // Search methods
    async searchPosts(query, params = {}) {
        const queryParams = new URLSearchParams({ q: query, ...params }).toString();
        return this.get(`/search?${queryParams}`, { auth: false });
    }

    async filterPosts(filters = {}) {
        const queryString = new URLSearchParams(filters).toString();
        return this.get(`/search/filter?${queryString}`, { auth: false });
    }

    async getTags() {
        return this.get('/search/tags', { auth: false });
    }

    // Stats methods
    async getStats() {
        return this.get('/stats', { auth: false });
    }

    // Health check
    async healthCheck() {
        return this.get('/health', { auth: false });
    }
}

// Create global API instance
window.api = new API();

// Utility functions
const formatDate = (dateString) => {
    // SQLite CURRENT_TIMESTAMP returns UTC time in format "YYYY-MM-DD HH:MM:SS"
    // We need to parse this correctly
    let date;
    
    if (dateString.includes('T') || dateString.includes('Z')) {
        // ISO format
        date = new Date(dateString);
    } else {
        // SQLite format "YYYY-MM-DD HH:MM:SS" - this is UTC time
        // Parse as UTC by adding 'Z' to make it explicit
        date = new Date(dateString.replace(' ', 'T') + 'Z');
    }
    
    // Get current time
    const now = new Date();
    
    // Calculate difference in seconds
    const diffInSeconds = Math.floor((now - date) / 1000);

    // Handle negative differences (future dates) or very small differences
    if (diffInSeconds < 0 || diffInSeconds < 30) {
        return 'just now';
    } else if (diffInSeconds < 60) {
        return 'just now';
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 2592000) {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days} day${days > 1 ? 's' : ''} ago`;
    } else {
        // Format date in local timezone (IST)
        return date.toLocaleDateString('en-IN', { 
            timeZone: 'Asia/Kolkata',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
};

const formatNumber = (num) => {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
};

const generateAvatar = (name, color) => {
    const initials = name
        .split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .join('')
        .substring(0, 2);
    
    return { initials, color };
};

const truncateText = (text, maxLength = 150) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
};

const sanitizeHTML = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
};

const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { API, formatDate, formatNumber, generateAvatar, truncateText, sanitizeHTML, debounce };
}
