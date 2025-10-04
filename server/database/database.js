const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

class Database {
    constructor() {
        this.db = null;
        this.init();
    }

    init() {
        // Create database directory if it doesn't exist
        const dbDir = path.join(__dirname);
        if (!fs.existsSync(dbDir)) {
            fs.mkdirSync(dbDir, { recursive: true });
        }

        // Initialize SQLite database
        const dbPath = path.join(__dirname, 'forums.db');
        this.db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                console.error('Error opening database:', err.message);
            } else {
                console.log('Connected to SQLite database');
                this.createTables();
            }
        });

        // Enable foreign keys
        this.db.run('PRAGMA foreign_keys = ON');
    }

    createTables() {
        // Create tables manually in the correct order
        const statements = [
            // Users table
            `CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                display_name VARCHAR(100),
                avatar_color VARCHAR(7) DEFAULT '#3498db',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // Posts table
            `CREATE TABLE IF NOT EXISTS posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                content TEXT,
                post_type VARCHAR(20) DEFAULT 'text',
                media_url VARCHAR(500),
                external_link VARCHAR(500),
                views INTEGER DEFAULT 0,
                upvotes INTEGER DEFAULT 0,
                downvotes INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )`,
            
            // Tags table
            `CREATE TABLE IF NOT EXISTS tags (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(50) UNIQUE NOT NULL,
                color VARCHAR(7) DEFAULT '#e74c3c',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // Post-Tags relationship table
            `CREATE TABLE IF NOT EXISTS post_tags (
                post_id INTEGER NOT NULL,
                tag_id INTEGER NOT NULL,
                PRIMARY KEY (post_id, tag_id),
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
            )`,
            
            // Replies table
            `CREATE TABLE IF NOT EXISTS replies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                post_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                parent_reply_id INTEGER,
                content TEXT NOT NULL,
                media_url VARCHAR(500),
                upvotes INTEGER DEFAULT 0,
                downvotes INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_reply_id) REFERENCES replies(id) ON DELETE CASCADE
            )`,
            
            // User votes table
            `CREATE TABLE IF NOT EXISTS user_votes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                post_id INTEGER,
                reply_id INTEGER,
                vote_type VARCHAR(10) NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (reply_id) REFERENCES replies(id) ON DELETE CASCADE,
                UNIQUE(user_id, post_id, reply_id)
            )`,
            
            // Post views table
            `CREATE TABLE IF NOT EXISTS post_views (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                post_id INTEGER NOT NULL,
                user_id INTEGER,
                ip_address VARCHAR(45),
                viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            )`
        ];
        
        console.log(`Creating ${statements.length} database tables...`);
        this.executeStatementsSequentially(statements, () => {
            console.log('All tables created, now inserting sample data...');
            setTimeout(() => this.insertSampleData(), 500);
        });
    }

    executeStatementsSequentially(statements, callback) {
        let index = 0;
        
        const executeNext = () => {
            if (index >= statements.length) {
                console.log('Database schema created successfully');
                if (callback) callback();
                return;
            }
            
            const statement = statements[index];
            this.db.run(statement, (err) => {
                if (err) {
                    console.error(`Error executing statement ${index + 1}:`, err.message);
                    console.error('Statement:', statement.substring(0, 100) + '...');
                } else {
                    console.log(`✅ Executed statement ${index + 1}/${statements.length}`);
                }
                index++;
                executeNext();
            });
        };
        
        executeNext();
    }

    insertSampleData() {
        // Insert sample users
        const sampleUsers = [
            ['john_doe', 'john@example.com', '$2a$10$hash1', 'John Doe', '#3498db'],
            ['jane_smith', 'jane@example.com', '$2a$10$hash2', 'Jane Smith', '#e74c3c'],
            ['tech_guru', 'guru@example.com', '$2a$10$hash3', 'Tech Guru', '#2ecc71'],
            ['code_ninja', 'ninja@example.com', '$2a$10$hash4', 'Code Ninja', '#f39c12'],
            ['test_user', 'test@example.com', '123456', 'Test User', '#9b59b6']
        ];

        const insertUser = this.db.prepare(`
            INSERT OR IGNORE INTO users (username, email, password_hash, display_name, avatar_color) 
            VALUES (?, ?, ?, ?, ?)
        `);

        sampleUsers.forEach(user => {
            insertUser.run(user);
        });
        insertUser.finalize();

        // Insert sample tags
        const sampleTags = [
            ['JavaScript', '#f7df1e'],
            ['Python', '#3776ab'],
            ['Web Development', '#61dafb'],
            ['Database', '#336791'],
            ['Tutorial', '#28a745'],
            ['Question', '#ffc107'],
            ['Discussion', '#6f42c1'],
            ['News', '#dc3545']
        ];

        const insertTag = this.db.prepare(`
            INSERT OR IGNORE INTO tags (name, color) VALUES (?, ?)
        `);

        sampleTags.forEach(tag => {
            insertTag.run(tag);
        });
        insertTag.finalize();

        // Insert sample posts
        setTimeout(() => {
            const samplePosts = [
                [1, 'Getting Started with JavaScript', 'A comprehensive guide for beginners', 'JavaScript is a versatile programming language...', 'text', null, null],
                [2, 'Best Practices for Database Design', 'Tips for scalable database architecture', 'When designing databases, consider normalization...', 'text', null, null],
                [3, 'Cool Web Development Tools', 'Check out these amazing tools!', 'Here are some tools that will boost your productivity...', 'link', null, 'https://example.com/tools'],
                [4, 'Python vs JavaScript: Which to Choose?', 'A detailed comparison', 'Both languages have their strengths...', 'text', null, null]
            ];

            const insertPost = this.db.prepare(`
                INSERT OR IGNORE INTO posts (user_id, title, description, content, post_type, media_url, external_link, views, upvotes) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            samplePosts.forEach((post, index) => {
                const views = Math.floor(Math.random() * 1000) + 50;
                const upvotes = Math.floor(Math.random() * 100) + 5;
                insertPost.run([...post, views, upvotes]);
            });
            insertPost.finalize();

            // Insert sample post-tag relationships
            setTimeout(() => {
                const postTags = [
                    [1, 1], [1, 5], // JavaScript post with JavaScript and Tutorial tags
                    [2, 4], [2, 7], // Database post with Database and Discussion tags
                    [3, 3], [3, 8], // Web dev post with Web Development and News tags
                    [4, 1], [4, 2], [4, 7] // Comparison post with JavaScript, Python, and Discussion tags
                ];

                const insertPostTag = this.db.prepare(`
                    INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)
                `);

                postTags.forEach(relation => {
                    insertPostTag.run(relation);
                });
                insertPostTag.finalize();
            }, 100);
        }, 100);
    }

    // Utility methods for database operations
    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, changes: this.changes });
                }
            });
        });
    }

    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.get(sql, params, (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    all(sql, params = []) {
        return new Promise((resolve, reject) => {
            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
    }

    close() {
        return new Promise((resolve, reject) => {
            this.db.close((err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('Database connection closed');
                    resolve();
                }
            });
        });
    }
}

module.exports = new Database();
