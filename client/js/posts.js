// Posts Management
class PostsManager {
    constructor() {
        this.currentPosts = [];
        this.currentPage = 1;
        this.totalPages = 1;
        this.currentFilters = {};
        this.currentSort = 'created_at';
        this.currentOrder = 'DESC';
        this.currentMode = 'home'; // home, trending, search
        this.availableTags = [];
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadTags();
        this.loadPosts();
        this.loadStats();
    }

    setupEventListeners() {
        // Navigation links
        document.getElementById('homeLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchMode('home');
        });

        document.getElementById('trendingLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchMode('trending');
        });

        document.getElementById('recentLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchMode('recent');
        });

        // Search
        const searchBtn = document.getElementById('searchBtn');
        const searchInput = document.getElementById('searchInput');
        
        searchBtn?.addEventListener('click', () => this.handleSearch());
        searchInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });

        // Filters
        document.getElementById('sortSelect')?.addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.loadPosts();
        });

        document.getElementById('applyFiltersBtn')?.addEventListener('click', () => this.applyFilters());
        document.getElementById('clearFiltersBtn')?.addEventListener('click', () => this.clearFilters());

        // Create post
        document.getElementById('createPostBtn')?.addEventListener('click', () => {
            authManager.requireAuth(() => this.showCreatePostModal());
        });

        // Refresh
        document.getElementById('refreshBtn')?.addEventListener('click', () => this.loadPosts());

        // Post form
        this.setupPostForm();
    }

    setupPostForm() {
        const postForm = document.getElementById('postForm');
        const postType = document.getElementById('postType');
        const mediaGroup = document.getElementById('mediaGroup');
        const linkGroup = document.getElementById('linkGroup');
        const mediaFile = document.getElementById('mediaFile');
        const filePreview = document.getElementById('filePreview');
        const cancelPostBtn = document.getElementById('cancelPostBtn');

        // Post type change
        postType?.addEventListener('change', (e) => {
            const type = e.target.value;
            mediaGroup.style.display = ['image', 'video'].includes(type) ? 'block' : 'none';
            linkGroup.style.display = type === 'link' ? 'block' : 'none';
        });

        // File preview
        mediaFile?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.previewFile(file, filePreview);
            }
        });

        // Form submission
        postForm?.addEventListener('submit', (e) => this.handlePostSubmit(e));
        cancelPostBtn?.addEventListener('click', () => this.closeCreatePostModal());

        // Tag suggestions
        this.setupTagSuggestions();
    }

    setupTagSuggestions() {
        const tagsInput = document.getElementById('postTags');
        const suggestions = document.getElementById('tagSuggestions');

        tagsInput?.addEventListener('input', debounce((e) => {
            const value = e.target.value;
            const lastTag = value.split(',').pop().trim().toLowerCase();
            
            if (lastTag.length > 0) {
                const matchingTags = this.availableTags
                    .filter(tag => tag.name.toLowerCase().includes(lastTag))
                    .slice(0, 5);
                
                this.renderTagSuggestions(matchingTags, suggestions, tagsInput);
            } else {
                suggestions.innerHTML = '';
            }
        }, 300));
    }

    renderTagSuggestions(tags, container, input) {
        container.innerHTML = tags.map(tag => 
            `<span class="tag-suggestion" data-tag="${tag.name}">${tag.name}</span>`
        ).join('');

        // Add click handlers
        container.querySelectorAll('.tag-suggestion').forEach(span => {
            span.addEventListener('click', () => {
                const currentTags = input.value.split(',').map(t => t.trim());
                currentTags.pop(); // Remove the partial tag
                currentTags.push(span.dataset.tag);
                input.value = currentTags.join(', ') + ', ';
                container.innerHTML = '';
                input.focus();
            });
        });
    }

    async loadTags() {
        try {
            const response = await api.getTags();
            this.availableTags = response.tags;
            this.renderTagFilters();
        } catch (error) {
            console.error('Error loading tags:', error);
        }
    }

    renderTagFilters() {
        const container = document.getElementById('tagFilters');
        if (!container) return;

        const popularTags = this.availableTags
            .sort((a, b) => b.post_count - a.post_count)
            .slice(0, 10);

        container.innerHTML = popularTags.map(tag => 
            `<span class="tag-filter" data-tag="${tag.name}" style="border-color: ${tag.color}">
                ${tag.name} (${tag.post_count})
            </span>`
        ).join('');

        // Add click handlers
        container.querySelectorAll('.tag-filter').forEach(span => {
            span.addEventListener('click', () => {
                span.classList.toggle('active');
            });
        });
    }

    switchMode(mode) {
        this.currentMode = mode;
        this.currentPage = 1;
        
        // Update navigation
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.getElementById(`${mode}Link`) || document.getElementById('homeLink');
        activeLink.classList.add('active');

        // Update title
        const titles = {
            home: 'Latest Posts',
            trending: 'Trending Posts',
            recent: 'Recent Posts'
        };
        
        document.getElementById('postsTitle').textContent = titles[mode] || 'Posts';

        this.loadPosts();
    }

    async handleSearch() {
        const query = document.getElementById('searchInput').value.trim();
        if (!query) return;

        this.currentMode = 'search';
        this.currentPage = 1;
        document.getElementById('postsTitle').textContent = `Search results for "${query}"`;

        try {
            this.showLoading();
            const response = await api.searchPosts(query, {
                page: this.currentPage,
                limit: 10,
                sort: this.currentSort,
                order: this.currentOrder
            });

            this.currentPosts = response.posts;
            this.totalPages = response.pagination.pages;
            this.renderPosts();
            this.renderPagination();
        } catch (error) {
            console.error('Search error:', error);
            ui.showToast('Search failed', 'error');
        } finally {
            this.hideLoading();
        }
    }

    async applyFilters() {
        const filters = this.collectFilters();
        this.currentFilters = filters;
        this.currentPage = 1;
        this.currentMode = 'filter';

        document.getElementById('postsTitle').textContent = 'Filtered Posts';

        try {
            this.showLoading();
            const response = await api.filterPosts({
                ...filters,
                page: this.currentPage,
                limit: 10,
                sortBy: this.currentSort,
                order: this.currentOrder
            });

            this.currentPosts = response.posts;
            this.totalPages = response.pagination.pages;
            this.renderPosts();
            this.renderPagination();
        } catch (error) {
            console.error('Filter error:', error);
            ui.showToast('Filter failed', 'error');
        } finally {
            this.hideLoading();
        }
    }

    collectFilters() {
        const filters = {};

        // Selected tags
        const selectedTags = Array.from(document.querySelectorAll('.tag-filter.active'))
            .map(span => span.dataset.tag);
        if (selectedTags.length > 0) {
            filters.tags = selectedTags;
        }

        // Date range
        const dateFrom = document.getElementById('dateFrom').value;
        const dateTo = document.getElementById('dateTo').value;
        if (dateFrom) filters.dateFrom = dateFrom;
        if (dateTo) filters.dateTo = dateTo;

        return filters;
    }

    clearFilters() {
        // Clear UI
        document.querySelectorAll('.tag-filter.active').forEach(span => {
            span.classList.remove('active');
        });
        document.getElementById('dateFrom').value = '';
        document.getElementById('dateTo').value = '';
        document.getElementById('sortSelect').value = 'created_at';

        // Reset state
        this.currentFilters = {};
        this.currentSort = 'created_at';
        this.currentOrder = 'DESC';

        // Reload posts
        this.switchMode('home');
    }

    async loadPosts() {
        try {
            this.showLoading();
            let response;

            switch (this.currentMode) {
                case 'trending':
                    response = await api.getTrendingPosts(10);
                    this.currentPosts = response.posts;
                    this.totalPages = 1;
                    break;
                
                case 'filter':
                    response = await api.filterPosts({
                        ...this.currentFilters,
                        page: this.currentPage,
                        limit: 10,
                        sortBy: this.currentSort,
                        order: this.currentOrder
                    });
                    this.currentPosts = response.posts;
                    this.totalPages = response.pagination.pages;
                    break;
                
                default:
                    response = await api.getPosts({
                        page: this.currentPage,
                        limit: 10,
                        sort: this.currentSort,
                        order: this.currentOrder
                    });
                    this.currentPosts = response.posts;
                    this.totalPages = response.pagination.pages;
            }

            this.renderPosts();
            this.renderPagination();
        } catch (error) {
            console.error('Error loading posts:', error);
            ui.showToast('Failed to load posts', 'error');
        } finally {
            this.hideLoading();
        }
    }

    renderPosts() {
        const container = document.getElementById('postsList');
        if (!container) return;

        if (this.currentPosts.length === 0) {
            container.innerHTML = `
                <div class="no-posts">
                    <i class="fas fa-inbox fa-3x"></i>
                    <h3>No posts found</h3>
                    <p>Be the first to create a post!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.currentPosts.map(post => this.renderPostCard(post)).join('');

        // Add event listeners
        container.querySelectorAll('.post-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.post-actions')) {
                    const postId = card.dataset.postId;
                    this.showPostDetail(postId);
                }
            });
        });

        // Vote buttons
        container.querySelectorAll('.vote-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const postId = btn.closest('.post-card').dataset.postId;
                const voteType = btn.dataset.vote;
                this.handleVote(postId, voteType);
            });
        });
    }

    renderPostCard(post) {
        const avatar = generateAvatar(post.display_name || post.username, post.avatar_color);
        const tags = post.tags.map((tag, index) => 
            `<span class="post-tag" style="background-color: ${post.tag_colors[index] || '#e74c3c'}">${tag}</span>`
        ).join('');

        let mediaContent = '';
        if (post.media_url) {
            if (post.post_type === 'image') {
                mediaContent = `<div class="post-media"><img src="http://localhost:5000${post.media_url}" alt="Post image"></div>`;
            } else if (post.post_type === 'video') {
                mediaContent = `<div class="post-media"><video controls><source src="http://localhost:5000${post.media_url}"></video></div>`;
            }
        }

        let linkContent = '';
        if (post.external_link) {
            linkContent = `<a href="${post.external_link}" class="post-link" target="_blank" rel="noopener">
                <i class="fas fa-external-link-alt"></i> Visit Link
            </a>`;
        }

        return `
            <div class="post-card" data-post-id="${post.id}">
                <div class="post-header">
                    <div class="post-avatar" style="background-color: ${avatar.color}">
                        ${avatar.initials}
                    </div>
                    <div class="post-meta">
                        <div class="post-author">${sanitizeHTML(post.display_name || post.username)}</div>
                        <div class="post-date">${formatDate(post.created_at)}</div>
                    </div>
                </div>
                
                <h3 class="post-title">${sanitizeHTML(post.title)}</h3>
                
                ${post.description ? `<p class="post-description">${sanitizeHTML(post.description)}</p>` : ''}
                
                <div class="post-content">${sanitizeHTML(truncateText(post.content, 200))}</div>
                
                ${mediaContent}
                ${linkContent}
                
                ${tags ? `<div class="post-tags">${tags}</div>` : ''}
                
                <div class="post-footer">
                    <div class="post-stats">
                        <span class="post-stat">
                            <i class="fas fa-eye"></i> ${formatNumber(post.views)}
                        </span>
                        <span class="post-stat">
                            <i class="fas fa-comment"></i> ${formatNumber(post.reply_count || 0)}
                        </span>
                    </div>
                    
                    <div class="post-actions">
                        <button class="vote-btn" data-vote="upvote" title="Upvote">
                            <i class="fas fa-arrow-up"></i> ${formatNumber(post.upvotes)}
                        </button>
                        <button class="vote-btn" data-vote="downvote" title="Downvote">
                            <i class="fas fa-arrow-down"></i> ${formatNumber(post.downvotes || 0)}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    async handleVote(postId, voteType) {
        if (!authManager.isAuthenticated()) {
            authManager.showAuthModal('login');
            return;
        }

        try {
            await api.votePost(postId, voteType);
            
            // Update the post in current posts
            const post = this.currentPosts.find(p => p.id == postId);
            if (post) {
                if (voteType === 'upvote') {
                    post.upvotes = (post.upvotes || 0) + 1;
                } else {
                    post.downvotes = (post.downvotes || 0) + 1;
                }
            }
            
            // Re-render posts to show updated vote counts
            this.renderPosts();
            
            ui.showToast('Vote recorded!', 'success');
        } catch (error) {
            console.error('Vote error:', error);
            ui.showToast('Failed to vote', 'error');
        }
    }

    renderPagination() {
        const container = document.getElementById('pagination');
        if (!container || this.totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let paginationHTML = '';

        // Previous button
        paginationHTML += `
            <button ${this.currentPage <= 1 ? 'disabled' : ''} onclick="postsManager.goToPage(${this.currentPage - 1})">
                <i class="fas fa-chevron-left"></i> Previous
            </button>
        `;

        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(this.totalPages, this.currentPage + 2);

        if (startPage > 1) {
            paginationHTML += `<button onclick="postsManager.goToPage(1)">1</button>`;
            if (startPage > 2) {
                paginationHTML += `<span>...</span>`;
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button ${i === this.currentPage ? 'class="active"' : ''} onclick="postsManager.goToPage(${i})">
                    ${i}
                </button>
            `;
        }

        if (endPage < this.totalPages) {
            if (endPage < this.totalPages - 1) {
                paginationHTML += `<span>...</span>`;
            }
            paginationHTML += `<button onclick="postsManager.goToPage(${this.totalPages})">${this.totalPages}</button>`;
        }

        // Next button
        paginationHTML += `
            <button ${this.currentPage >= this.totalPages ? 'disabled' : ''} onclick="postsManager.goToPage(${this.currentPage + 1})">
                Next <i class="fas fa-chevron-right"></i>
            </button>
        `;

        container.innerHTML = paginationHTML;
    }

    goToPage(page) {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        
        this.currentPage = page;
        this.loadPosts();
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    showCreatePostModal() {
        const modal = document.getElementById('postModal');
        const title = document.getElementById('postModalTitle');
        const submitBtn = document.getElementById('submitPostBtn');
        
        title.textContent = 'Create New Post';
        submitBtn.textContent = 'Create Post';
        
        // Reset form
        document.getElementById('postForm').reset();
        document.getElementById('mediaGroup').style.display = 'none';
        document.getElementById('linkGroup').style.display = 'none';
        document.getElementById('filePreview').innerHTML = '';
        
        authManager.showModal(modal);
    }

    closeCreatePostModal() {
        const modal = document.getElementById('postModal');
        authManager.closeModal(modal);
    }

    async handlePostSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        const submitBtn = document.getElementById('submitPostBtn');
        const originalText = submitBtn.textContent;

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            // Process tags
            const tagsString = formData.get('tags');
            if (tagsString) {
                const tags = tagsString.split(',').map(tag => tag.trim()).filter(tag => tag);
                formData.delete('tags');
                tags.forEach(tag => formData.append('tags', tag));
            }

            await api.createPost(formData);
            
            this.closeCreatePostModal();
            ui.showToast('Post created successfully!', 'success');
            
            // Reload posts
            this.currentPage = 1;
            this.loadPosts();
            
        } catch (error) {
            console.error('Post creation error:', error);
            ui.showToast(error.message || 'Failed to create post', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

    previewFile(file, container) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type.startsWith('video/');
            
            if (isImage) {
                container.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            } else if (isVideo) {
                container.innerHTML = `<video controls><source src="${e.target.result}"></video>`;
            } else {
                container.innerHTML = `<p>File selected: ${file.name}</p>`;
            }
        };
        
        reader.readAsDataURL(file);
    }

    async showPostDetail(postId) {
        try {
            const modal = document.getElementById('postDetailModal');
            const content = document.getElementById('postDetailContent');
            const repliesList = document.getElementById('repliesList');
            
            authManager.showModal(modal);
            content.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
            
            // Load post details
            const postResponse = await api.getPost(postId);
            const post = postResponse.post;
            
            // Load replies
            const repliesResponse = await api.getReplies(postId);
            const replies = repliesResponse.replies;
            
            // Render post detail
            content.innerHTML = this.renderPostDetail(post);
            
            // Render replies
            repliesList.innerHTML = replies.map(reply => this.renderReply(reply)).join('');
            
            // Setup reply form
            this.setupReplyForm(postId);
            
        } catch (error) {
            console.error('Error loading post detail:', error);
            ui.showToast('Failed to load post details', 'error');
        }
    }

    renderPostDetail(post) {
        const avatar = generateAvatar(post.display_name || post.username, post.avatar_color);
        const tags = post.tags.map((tag, index) => 
            `<span class="post-tag" style="background-color: ${post.tag_colors[index] || '#e74c3c'}">${tag}</span>`
        ).join('');

        let mediaContent = '';
        if (post.media_url) {
            if (post.post_type === 'image') {
                mediaContent = `<div class="post-media"><img src="http://localhost:5000${post.media_url}" alt="Post image"></div>`;
            } else if (post.post_type === 'video') {
                mediaContent = `<div class="post-media"><video controls><source src="http://localhost:5000${post.media_url}"></video></div>`;
            }
        }

        let linkContent = '';
        if (post.external_link) {
            linkContent = `<a href="${post.external_link}" class="post-link" target="_blank" rel="noopener">
                <i class="fas fa-external-link-alt"></i> Visit Link
            </a>`;
        }

        return `
            <div class="post-detail">
                <div class="post-header">
                    <div class="post-avatar" style="background-color: ${avatar.color}">
                        ${avatar.initials}
                    </div>
                    <div class="post-meta">
                        <div class="post-author">${sanitizeHTML(post.display_name || post.username)}</div>
                        <div class="post-date">${formatDate(post.created_at)}</div>
                    </div>
                </div>
                
                <h2 class="post-title">${sanitizeHTML(post.title)}</h2>
                
                ${post.description ? `<p class="post-description">${sanitizeHTML(post.description)}</p>` : ''}
                
                <div class="post-content">${sanitizeHTML(post.content)}</div>
                
                ${mediaContent}
                ${linkContent}
                
                ${tags ? `<div class="post-tags">${tags}</div>` : ''}
                
                <div class="post-footer">
                    <div class="post-stats">
                        <span class="post-stat">
                            <i class="fas fa-eye"></i> ${formatNumber(post.views)}
                        </span>
                        <span class="post-stat">
                            <i class="fas fa-arrow-up"></i> ${formatNumber(post.upvotes)}
                        </span>
                        <span class="post-stat">
                            <i class="fas fa-arrow-down"></i> ${formatNumber(post.downvotes || 0)}
                        </span>
                    </div>
                </div>
            </div>
        `;
    }

    renderReply(reply) {
        const avatar = generateAvatar(reply.display_name || reply.username, reply.avatar_color);
        
        return `
            <div class="reply-card">
                <div class="reply-header">
                    <div class="reply-avatar" style="background-color: ${avatar.color}">
                        ${avatar.initials}
                    </div>
                    <div class="reply-meta">
                        <div class="reply-author">${sanitizeHTML(reply.display_name || reply.username)}</div>
                        <div class="reply-date">${formatDate(reply.created_at)}</div>
                    </div>
                </div>
                
                <div class="reply-content">${sanitizeHTML(reply.content)}</div>
                
                <div class="reply-actions-inline">
                    <span class="post-stat">
                        <i class="fas fa-arrow-up"></i> ${formatNumber(reply.upvotes || 0)}
                    </span>
                    <span class="post-stat">
                        <i class="fas fa-arrow-down"></i> ${formatNumber(reply.downvotes || 0)}
                    </span>
                </div>
            </div>
        `;
    }

    setupReplyForm(postId) {
        const addReplyBtn = document.getElementById('addReplyBtn');
        const replyForm = document.getElementById('replyForm');
        const submitReplyBtn = document.getElementById('submitReplyBtn');
        const cancelReplyBtn = document.getElementById('cancelReplyBtn');
        const replyContent = document.getElementById('replyContent');

        addReplyBtn.onclick = () => {
            if (!authManager.isAuthenticated()) {
                authManager.showAuthModal('login');
                return;
            }
            
            replyForm.style.display = 'block';
            addReplyBtn.style.display = 'none';
            replyContent.focus();
        };

        cancelReplyBtn.onclick = () => {
            replyForm.style.display = 'none';
            addReplyBtn.style.display = 'block';
            replyContent.value = '';
        };

        submitReplyBtn.onclick = async () => {
            const content = replyContent.value.trim();
            if (!content) return;

            try {
                submitReplyBtn.disabled = true;
                submitReplyBtn.textContent = 'Posting...';

                await api.createReply(postId, { content });
                
                ui.showToast('Reply posted successfully!', 'success');
                
                // Reload post detail
                this.showPostDetail(postId);
                
            } catch (error) {
                console.error('Reply error:', error);
                ui.showToast('Failed to post reply', 'error');
            } finally {
                submitReplyBtn.disabled = false;
                submitReplyBtn.textContent = 'Post Reply';
            }
        };
    }

    async loadStats() {
        try {
            const response = await api.getStats();
            const stats = response.stats;
            
            document.getElementById('totalPosts').textContent = formatNumber(stats.total_posts || 0);
            document.getElementById('totalUsers').textContent = formatNumber(stats.total_users || 0);
            document.getElementById('totalViews').textContent = formatNumber(stats.total_views || 0);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    showLoading() {
        document.getElementById('loadingSpinner').style.display = 'block';
    }

    hideLoading() {
        document.getElementById('loadingSpinner').style.display = 'none';
    }
}

// Create global posts manager instance
window.postsManager = new PostsManager();
