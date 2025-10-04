const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Filter = require('bad-words');
const { v4: uuidv4 } = require('uuid');

const database = require('./database/database');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Initialize profanity filter
const filter = new Filter();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static file serving for uploads
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(__dirname, 'uploads');
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}-${file.originalname}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: (req, file, cb) => {
        // Allow images and videos
        if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image and video files are allowed'));
        }
    }
});

// Authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (!err) {
                req.user = user;
            }
        });
    }
    next();
};

// Utility function to clean content
const cleanContent = (content) => {
    return filter.clean(content);
};

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Authentication routes
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password, displayName } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Username, email, and password are required' });
        }

        // Check if user already exists
        const existingUser = await database.get(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUser) {
            return res.status(400).json({ error: 'Username or email already exists' });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Generate avatar color
        const colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];
        const avatarColor = colors[Math.floor(Math.random() * colors.length)];

        // Insert user
        const result = await database.run(
            'INSERT INTO users (username, email, password_hash, display_name, avatar_color) VALUES (?, ?, ?, ?, ?)',
            [username, email, passwordHash, displayName || username, avatarColor]
        );

        // Generate JWT token
        const token = jwt.sign(
            { id: result.id, username, email },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: result.id,
                username,
                email,
                displayName: displayName || username,
                avatarColor
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        // Find user
        const user = await database.get(
            'SELECT * FROM users WHERE username = ? OR email = ?',
            [username, username]
        );

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                displayName: user.display_name,
                avatarColor: user.avatar_color
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Posts routes
app.get('/api/posts', optionalAuth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const sortBy = req.query.sort || 'created_at';
        const order = req.query.order || 'DESC';

        // Validate sort parameters
        const validSorts = ['created_at', 'upvotes', 'views', 'title'];
        const validOrders = ['ASC', 'DESC'];
        
        const finalSort = validSorts.includes(sortBy) ? sortBy : 'created_at';
        const finalOrder = validOrders.includes(order.toUpperCase()) ? order.toUpperCase() : 'DESC';

        const posts = await database.all(`
            SELECT 
                p.*,
                u.username,
                u.display_name,
                u.avatar_color,
                GROUP_CONCAT(t.name) as tags,
                GROUP_CONCAT(t.color) as tag_colors,
                COUNT(r.id) as reply_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.id
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            LEFT JOIN replies r ON p.id = r.post_id
            GROUP BY p.id
            ORDER BY p.${finalSort} ${finalOrder}
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        // Get total count for pagination
        const totalResult = await database.get('SELECT COUNT(*) as total FROM posts');
        const total = totalResult.total;

        // Format posts
        const formattedPosts = posts.map(post => ({
            ...post,
            tags: post.tags ? post.tags.split(',') : [],
            tag_colors: post.tag_colors ? post.tag_colors.split(',') : [],
            reply_count: parseInt(post.reply_count) || 0
        }));

        res.json({
            posts: formattedPosts,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching posts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/posts/trending', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;

        const posts = await database.all(`
            SELECT 
                p.*,
                u.username,
                u.display_name,
                u.avatar_color,
                GROUP_CONCAT(t.name) as tags,
                GROUP_CONCAT(t.color) as tag_colors,
                COUNT(r.id) as reply_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.id
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            LEFT JOIN replies r ON p.id = r.post_id
            WHERE p.created_at > datetime('now', '-7 days')
            GROUP BY p.id
            ORDER BY (p.upvotes * 0.7 + p.views * 0.2 + COUNT(r.id) * 0.1) DESC
            LIMIT ?
        `, [limit]);

        const formattedPosts = posts.map(post => ({
            ...post,
            tags: post.tags ? post.tags.split(',') : [],
            tag_colors: post.tag_colors ? post.tag_colors.split(',') : [],
            reply_count: parseInt(post.reply_count) || 0
        }));

        res.json({ posts: formattedPosts });
    } catch (error) {
        console.error('Error fetching trending posts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/posts/:id', optionalAuth, async (req, res) => {
    try {
        const postId = req.params.id;

        // Increment view count
        await database.run('UPDATE posts SET views = views + 1 WHERE id = ?', [postId]);

        // Track view if user is authenticated
        if (req.user) {
            await database.run(
                'INSERT OR IGNORE INTO post_views (post_id, user_id) VALUES (?, ?)',
                [postId, req.user.id]
            );
        }

        const post = await database.get(`
            SELECT 
                p.*,
                u.username,
                u.display_name,
                u.avatar_color,
                GROUP_CONCAT(t.name) as tags,
                GROUP_CONCAT(t.color) as tag_colors
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.id
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            WHERE p.id = ?
            GROUP BY p.id
        `, [postId]);

        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        // Format post
        const formattedPost = {
            ...post,
            tags: post.tags ? post.tags.split(',') : [],
            tag_colors: post.tag_colors ? post.tag_colors.split(',') : []
        };

        res.json({ post: formattedPost });
    } catch (error) {
        console.error('Error fetching post:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/posts', authenticateToken, upload.single('media'), async (req, res) => {
    try {
        const { title, description, content, postType, externalLink, tags } = req.body;

        if (!title || !content) {
            return res.status(400).json({ error: 'Title and content are required' });
        }

        // Clean content for profanity
        const cleanTitle = cleanContent(title);
        const cleanDescription = description ? cleanContent(description) : null;
        const cleanContentText = cleanContent(content);

        // Handle media upload
        let mediaUrl = null;
        if (req.file) {
            mediaUrl = `/uploads/${req.file.filename}`;
        }

        // Insert post
        const result = await database.run(`
            INSERT INTO posts (user_id, title, description, content, post_type, media_url, external_link)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [req.user.id, cleanTitle, cleanDescription, cleanContentText, postType || 'text', mediaUrl, externalLink]);

        const postId = result.id;

        // Handle tags
        if (tags && Array.isArray(tags)) {
            for (const tagName of tags) {
                // Insert tag if it doesn't exist
                await database.run('INSERT OR IGNORE INTO tags (name) VALUES (?)', [tagName]);
                
                // Get tag ID
                const tag = await database.get('SELECT id FROM tags WHERE name = ?', [tagName]);
                
                // Link post to tag
                await database.run('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [postId, tag.id]);
            }
        }

        res.status(201).json({
            message: 'Post created successfully',
            postId: postId
        });
    } catch (error) {
        console.error('Error creating post:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Import route modules
const postsRoutes = require('./routes/posts');
const searchRoutes = require('./routes/search');

// Use routes
// Mount posts routes with optional auth
app.use('/api/posts', optionalAuth, postsRoutes);
app.use('/api/search', optionalAuth, searchRoutes);

// Additional utility routes
app.get('/api/stats', async (req, res) => {
    try {
        const stats = await database.all(`
            SELECT 
                (SELECT COUNT(*) FROM posts) as total_posts,
                (SELECT COUNT(*) FROM replies) as total_replies,
                (SELECT COUNT(*) FROM users) as total_users,
                (SELECT COUNT(*) FROM tags) as total_tags,
                (SELECT SUM(views) FROM posts) as total_views,
                (SELECT SUM(upvotes) FROM posts) as total_upvotes
        `);

        res.json({ stats: stats[0] });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Unhandled error:', error);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
    console.log(`Upload directory: ${uploadsDir}`);
});
