// Authentication Management
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Check for existing token and validate
        const token = localStorage.getItem('authToken');
        const userData = localStorage.getItem('userData');
        
        if (token && userData) {
            try {
                this.currentUser = JSON.parse(userData);
                api.setToken(token);
                this.updateUI();
            } catch (error) {
                console.error('Error parsing stored user data:', error);
                this.logout();
            }
        }

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Auth modal controls
        const authModal = document.getElementById('authModal');
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const loginTab = document.getElementById('loginTab');
        const registerTab = document.getElementById('registerTab');
        const authForm = document.getElementById('authForm');
        const cancelAuthBtn = document.getElementById('cancelAuthBtn');
        const logoutBtn = document.getElementById('logoutBtn');

        // Modal close buttons
        const modalCloses = document.querySelectorAll('.modal-close');
        modalCloses.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal);
            });
        });

        // Click outside modal to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal(e.target);
            }
        });

        // Auth buttons
        loginBtn?.addEventListener('click', () => this.showAuthModal('login'));
        registerBtn?.addEventListener('click', () => this.showAuthModal('register'));
        logoutBtn?.addEventListener('click', () => this.logout());

        // Auth tabs
        loginTab?.addEventListener('click', () => this.switchAuthTab('login'));
        registerTab?.addEventListener('click', () => this.switchAuthTab('register'));

        // Auth form
        authForm?.addEventListener('submit', (e) => this.handleAuthSubmit(e));
        cancelAuthBtn?.addEventListener('click', () => this.closeModal(authModal));
    }

    showAuthModal(mode = 'login') {
        const modal = document.getElementById('authModal');
        const title = document.getElementById('authModalTitle');
        const submitBtn = document.getElementById('submitAuthBtn');
        
        this.switchAuthTab(mode);
        title.textContent = mode === 'login' ? 'Login' : 'Register';
        submitBtn.textContent = mode === 'login' ? 'Login' : 'Register';
        
        this.showModal(modal);
    }

    switchAuthTab(mode) {
        const loginTab = document.getElementById('loginTab');
        const registerTab = document.getElementById('registerTab');
        const emailGroup = document.getElementById('emailGroup');
        const displayNameGroup = document.getElementById('displayNameGroup');
        const authForm = document.getElementById('authForm');

        // Update tab states
        loginTab.classList.toggle('active', mode === 'login');
        registerTab.classList.toggle('active', mode === 'register');

        // Show/hide additional fields for registration
        emailGroup.style.display = mode === 'register' ? 'block' : 'none';
        displayNameGroup.style.display = mode === 'register' ? 'block' : 'none';

        // Update form validation
        const emailInput = document.getElementById('authEmail');
        if (emailInput) {
            emailInput.required = mode === 'register';
        }

        // Store current mode
        authForm.dataset.mode = mode;

        // Clear form
        authForm.reset();
    }

    async handleAuthSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const mode = form.dataset.mode;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const submitBtn = document.getElementById('submitAuthBtn');
        const originalText = submitBtn.textContent;
        
        try {
            submitBtn.disabled = true;
            submitBtn.textContent = mode === 'login' ? 'Logging in...' : 'Registering...';

            let response;
            if (mode === 'login') {
                response = await api.login({
                    username: data.username,
                    password: data.password
                });
            } else {
                response = await api.register({
                    username: data.username,
                    email: data.email,
                    password: data.password,
                    displayName: data.displayName
                });
            }

            // Store auth data
            this.currentUser = response.user;
            api.setToken(response.token);
            localStorage.setItem('userData', JSON.stringify(response.user));

            // Update UI
            this.updateUI();
            this.closeModal(document.getElementById('authModal'));
            
            // Show success message
            ui.showToast(`${mode === 'login' ? 'Login' : 'Registration'} successful!`, 'success');

            // Refresh posts to show user-specific content
            if (window.postsManager) {
                window.postsManager.loadPosts();
            }

        } catch (error) {
            console.error('Auth error:', error);
            ui.showToast(error.message || 'Authentication failed', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

    logout() {
        // Clear stored data
        this.currentUser = null;
        api.setToken(null);
        localStorage.removeItem('userData');
        localStorage.removeItem('authToken');

        // Update UI
        this.updateUI();
        
        // Show success message
        ui.showToast('Logged out successfully', 'info');

        // Refresh posts
        if (window.postsManager) {
            window.postsManager.loadPosts();
        }
    }

    updateUI() {
        const userMenu = document.getElementById('userMenu');
        const authButtons = document.getElementById('authButtons');
        const userAvatar = document.getElementById('userAvatar');
        const userName = document.getElementById('userName');
        const createPostBtn = document.getElementById('createPostBtn');

        if (this.currentUser) {
            // Show user menu, hide auth buttons
            userMenu.style.display = 'flex';
            authButtons.style.display = 'none';
            createPostBtn.style.display = 'flex';

            // Update user info
            const avatar = generateAvatar(this.currentUser.displayName || this.currentUser.username, this.currentUser.avatarColor);
            userAvatar.textContent = avatar.initials;
            userAvatar.style.backgroundColor = avatar.color;
            userName.textContent = this.currentUser.displayName || this.currentUser.username;
        } else {
            // Show auth buttons, hide user menu
            userMenu.style.display = 'none';
            authButtons.style.display = 'flex';
            createPostBtn.style.display = 'none';
        }
    }

    showModal(modal) {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closeModal(modal) {
        modal.classList.remove('show');
        document.body.style.overflow = '';
    }

    isAuthenticated() {
        return !!this.currentUser;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    requireAuth(callback) {
        if (this.isAuthenticated()) {
            callback();
        } else {
            this.showAuthModal('login');
            ui.showToast('Please log in to continue', 'warning');
        }
    }
}

// Create global auth manager instance
window.authManager = new AuthManager();
