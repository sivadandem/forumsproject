// Main Application Controller
class ForumsApp {
    constructor() {
        this.isInitialized = false;
        this.init();
    }

    async init() {
        if (this.isInitialized) return;

        try {
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.init());
                return;
            }

            console.log('🚀 Initializing Forums App...');

            // Check backend connectivity
            await this.checkBackendHealth();

            // Initialize all managers
            this.initializeManagers();

            // Setup global error handling
            this.setupErrorHandling();

            // Setup service worker for offline support (optional)
            this.setupServiceWorker();

            // Mark as initialized
            this.isInitialized = true;

            console.log('✅ Forums App initialized successfully');
            
            // Show welcome message for new users
            this.showWelcomeMessage();

        } catch (error) {
            console.error('❌ Failed to initialize Forums App:', error);
            this.handleInitializationError(error);
        }
    }

    async checkBackendHealth() {
        try {
            await api.healthCheck();
            console.log('✅ Backend connection established');
        } catch (error) {
            console.warn('⚠️ Backend connection failed:', error.message);
            ui.showToast('Unable to connect to server. Some features may not work.', 'warning', 8000);
            throw error;
        }
    }

    initializeManagers() {
        // Managers are already initialized globally
        // Just ensure they're properly connected
        
        if (!window.authManager) {
            console.error('AuthManager not initialized');
            throw new Error('AuthManager initialization failed');
        }

        if (!window.postsManager) {
            console.error('PostsManager not initialized');
            throw new Error('PostsManager initialization failed');
        }

        if (!window.ui) {
            console.error('UIManager not initialized');
            throw new Error('UIManager initialization failed');
        }

        console.log('✅ All managers initialized');
    }

    setupErrorHandling() {
        // Global error handler
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.handleGlobalError(event.error);
        });

        // Unhandled promise rejection handler
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.handleGlobalError(event.reason);
        });

        // Network error detection
        window.addEventListener('online', () => {
            ui.showToast('Connection restored', 'success');
            this.handleConnectionRestored();
        });

        window.addEventListener('offline', () => {
            ui.showToast('Connection lost. Working offline.', 'warning');
            this.handleConnectionLost();
        });
    }

    handleGlobalError(error) {
        // Don't show toast for every error to avoid spam
        if (error && error.message && !error.message.includes('Network')) {
            console.error('Application error:', error);
        }
    }

    handleConnectionRestored() {
        // Refresh data when connection is restored
        if (postsManager) {
            postsManager.loadPosts();
            postsManager.loadStats();
        }
    }

    handleConnectionLost() {
        // Handle offline mode
        // Could implement offline storage here
    }

    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered:', registration);
                })
                .catch(error => {
                    console.log('Service Worker registration failed:', error);
                });
        }
    }

    handleInitializationError(error) {
        // Show user-friendly error message
        const errorContainer = document.createElement('div');
        errorContainer.className = 'initialization-error';
        errorContainer.innerHTML = `
            <div class="error-content">
                <i class="fas fa-exclamation-triangle"></i>
                <h2>Unable to Start Application</h2>
                <p>There was a problem initializing the Forums app. Please try refreshing the page.</p>
                <button onclick="window.location.reload()" class="btn btn-primary">
                    <i class="fas fa-refresh"></i> Refresh Page
                </button>
                <details>
                    <summary>Technical Details</summary>
                    <pre>${error.message}</pre>
                </details>
            </div>
        `;

        // Clear existing content and show error
        document.body.innerHTML = '';
        document.body.appendChild(errorContainer);

        // Add error styles
        const errorStyles = document.createElement('style');
        errorStyles.textContent = `
            .initialization-error {
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                background: #f8f9fa;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            .error-content {
                text-align: center;
                padding: 2rem;
                background: white;
                border-radius: 8px;
                box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                max-width: 500px;
            }
            .error-content i {
                font-size: 3rem;
                color: #dc3545;
                margin-bottom: 1rem;
            }
            .error-content h2 {
                margin-bottom: 1rem;
                color: #343a40;
            }
            .error-content p {
                margin-bottom: 2rem;
                color: #6c757d;
            }
            .error-content details {
                margin-top: 1rem;
                text-align: left;
            }
            .error-content pre {
                background: #f8f9fa;
                padding: 1rem;
                border-radius: 4px;
                font-size: 0.875rem;
                overflow-x: auto;
            }
        `;
        document.head.appendChild(errorStyles);
    }

    showWelcomeMessage() {
        // Show welcome message for first-time visitors
        const hasVisited = localStorage.getItem('hasVisited');
        
        if (!hasVisited) {
            setTimeout(() => {
                ui.showToast('Welcome to Forums! Create an account to start posting and engaging with the community.', 'info', 10000);
                localStorage.setItem('hasVisited', 'true');
            }, 2000);
        }
    }

    // Utility methods for app-wide functionality
    
    async refreshAllData() {
        try {
            ui.showProgressBar(0);
            
            // Refresh posts
            ui.showProgressBar(25);
            await postsManager.loadPosts();
            
            // Refresh stats
            ui.showProgressBar(50);
            await postsManager.loadStats();
            
            // Refresh tags
            ui.showProgressBar(75);
            await postsManager.loadTags();
            
            ui.showProgressBar(100);
            ui.showToast('Data refreshed successfully', 'success');
            
        } catch (error) {
            console.error('Error refreshing data:', error);
            ui.showToast('Failed to refresh data', 'error');
        } finally {
            setTimeout(() => ui.hideProgressBar(), 500);
        }
    }

    // App state management
    getAppState() {
        return {
            isAuthenticated: authManager.isAuthenticated(),
            currentUser: authManager.getCurrentUser(),
            currentPage: postsManager.currentPage,
            currentMode: postsManager.currentMode,
            currentFilters: postsManager.currentFilters,
            theme: ui.getTheme()
        };
    }

    // Export data functionality
    async exportUserData() {
        if (!authManager.isAuthenticated()) {
            ui.showToast('Please log in to export your data', 'warning');
            return;
        }

        try {
            const userData = {
                user: authManager.getCurrentUser(),
                exportDate: new Date().toISOString(),
                // Could add user's posts, votes, etc. here
            };

            const dataStr = JSON.stringify(userData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `forums-data-${Date.now()}.json`;
            link.click();
            
            URL.revokeObjectURL(url);
            ui.showToast('Data exported successfully', 'success');
            
        } catch (error) {
            console.error('Export error:', error);
            ui.showToast('Failed to export data', 'error');
        }
    }

    // Performance monitoring
    measurePerformance() {
        if ('performance' in window) {
            const navigation = performance.getEntriesByType('navigation')[0];
            const loadTime = navigation.loadEventEnd - navigation.loadEventStart;
            
            console.log(`📊 App load time: ${loadTime}ms`);
            
            // Report to analytics if needed
            if (loadTime > 3000) {
                console.warn('⚠️ Slow app load detected');
            }
        }
    }

    // Cleanup on page unload
    cleanup() {
        // Cancel any pending requests
        // Clear intervals/timeouts
        // Save state if needed
        console.log('🧹 Cleaning up Forums App...');
    }
}

// Initialize the application
const forumsApp = new ForumsApp();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    forumsApp.cleanup();
});

// Performance measurement
window.addEventListener('load', () => {
    forumsApp.measurePerformance();
});

// Make app globally available for debugging
window.forumsApp = forumsApp;

// Development helpers
if (typeof process !== 'undefined' && process?.env?.NODE_ENV === 'development') {
    window.debugApp = {
        api: window.api,
        auth: window.authManager,
        posts: window.postsManager,
        ui: window.ui,
        app: forumsApp,
        
        // Helper functions for debugging
        async testAPI() {
            try {
                const health = await api.healthCheck();
                console.log('API Health:', health);
                
                const posts = await api.getPosts({ limit: 5 });
                console.log('Sample Posts:', posts);
                
                return { health, posts };
            } catch (error) {
                console.error('API Test failed:', error);
                return { error };
            }
        },
        
        simulateError() {
            throw new Error('Test error for debugging');
        },
        
        clearStorage() {
            localStorage.clear();
            sessionStorage.clear();
            console.log('Storage cleared');
        }
    };
    
    console.log('🔧 Development mode: window.debugApp available');
}
