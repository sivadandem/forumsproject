const express = require('express');
const router = express.Router();
const database = require('../database/database');

// Import authentication middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    const jwt = require('jsonwebtoken');
    jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// Update post
router.put('/:id', async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const postId = req.params.id;
        const { title, description, content } = req.body;

        // Verify post ownership
        const post = await database.get('SELECT user_id FROM posts WHERE id = ?', [postId]);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        if (post.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to update this post' });
        }

        // Update post
        await database.run(`
            UPDATE posts 
            SET title = ?, description = ?, content = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `, [title, description, content, postId]);

        res.json({ message: 'Post updated successfully' });
    } catch (error) {
        console.error('Error updating post:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete post
router.delete('/:id', async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const postId = req.params.id;

        // Verify post ownership
        const post = await database.get('SELECT user_id FROM posts WHERE id = ?', [postId]);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        if (post.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized to delete this post' });
        }

        // Delete post (cascading will handle related records)
        await database.run('DELETE FROM posts WHERE id = ?', [postId]);

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Error deleting post:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Upvote/downvote post
router.post('/:id/vote', async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const postId = req.params.id;
        const { voteType } = req.body; // 'upvote' or 'downvote'

        if (!['upvote', 'downvote'].includes(voteType)) {
            return res.status(400).json({ error: 'Invalid vote type' });
        }

        // Check if user already voted
        const existingVote = await database.get(
            'SELECT vote_type FROM user_votes WHERE user_id = ? AND post_id = ?',
            [req.user.id, postId]
        );

        if (existingVote) {
            if (existingVote.vote_type === voteType) {
                // Remove vote if same type
                await database.run(
                    'DELETE FROM user_votes WHERE user_id = ? AND post_id = ?',
                    [req.user.id, postId]
                );

                // Update post vote count
                const column = voteType === 'upvote' ? 'upvotes' : 'downvotes';
                await database.run(`UPDATE posts SET ${column} = ${column} - 1 WHERE id = ?`, [postId]);

                res.json({ message: 'Vote removed' });
            } else {
                // Change vote type
                await database.run(
                    'UPDATE user_votes SET vote_type = ? WHERE user_id = ? AND post_id = ?',
                    [voteType, req.user.id, postId]
                );

                // Update post vote counts
                if (voteType === 'upvote') {
                    await database.run('UPDATE posts SET upvotes = upvotes + 1, downvotes = downvotes - 1 WHERE id = ?', [postId]);
                } else {
                    await database.run('UPDATE posts SET downvotes = downvotes + 1, upvotes = upvotes - 1 WHERE id = ?', [postId]);
                }

                res.json({ message: 'Vote updated' });
            }
        } else {
            // Add new vote
            await database.run(
                'INSERT INTO user_votes (user_id, post_id, vote_type) VALUES (?, ?, ?)',
                [req.user.id, postId, voteType]
            );

            // Update post vote count
            const column = voteType === 'upvote' ? 'upvotes' : 'downvotes';
            await database.run(`UPDATE posts SET ${column} = ${column} + 1 WHERE id = ?`, [postId]);

            res.json({ message: 'Vote added' });
        }
    } catch (error) {
        console.error('Error voting on post:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get replies for a post (no auth required for reading)
router.get('/:id/replies', async (req, res) => {
    try {
        const postId = req.params.id;

        const replies = await database.all(`
            SELECT 
                r.*,
                u.username,
                u.display_name,
                u.avatar_color
            FROM replies r
            LEFT JOIN users u ON r.user_id = u.id
            WHERE r.post_id = ?
            ORDER BY r.created_at ASC
        `, [postId]);

        res.json({ replies });
    } catch (error) {
        console.error('Error fetching replies:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add reply to post
router.post('/:id/replies', async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const postId = req.params.id;
        const { content, parentReplyId } = req.body;

        if (!content) {
            return res.status(400).json({ error: 'Content is required' });
        }

        // Clean content for profanity (filter is available globally in server.js)
        const Filter = require('bad-words');
        const filter = new Filter();
        const cleanContent = filter.clean(content);

        const result = await database.run(`
            INSERT INTO replies (post_id, user_id, parent_reply_id, content)
            VALUES (?, ?, ?, ?)
        `, [postId, req.user.id, parentReplyId || null, cleanContent]);

        res.status(201).json({
            message: 'Reply added successfully',
            replyId: result.id
        });
    } catch (error) {
        console.error('Error adding reply:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
