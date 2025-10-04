const express = require('express');
const router = express.Router();
const database = require('../database/database');

// Search posts
router.get('/', async (req, res) => {
    try {
        const query = req.query.q;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        if (!query) {
            return res.status(400).json({ error: 'Search query is required' });
        }

        // Use FTS5 for full-text search
        const posts = await database.all(`
            SELECT 
                p.*,
                u.username,
                u.display_name,
                u.avatar_color,
                GROUP_CONCAT(t.name) as tags,
                GROUP_CONCAT(t.color) as tag_colors,
                COUNT(r.id) as reply_count,
                bm25(posts_fts) as rank
            FROM posts_fts
            JOIN posts p ON posts_fts.rowid = p.id
            LEFT JOIN users u ON p.user_id = u.id
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            LEFT JOIN replies r ON p.id = r.post_id
            WHERE posts_fts MATCH ?
            GROUP BY p.id
            ORDER BY rank
            LIMIT ? OFFSET ?
        `, [query, limit, offset]);

        // Get total count for pagination
        const totalResult = await database.get(`
            SELECT COUNT(*) as total 
            FROM posts_fts 
            WHERE posts_fts MATCH ?
        `, [query]);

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
            },
            query
        });
    } catch (error) {
        console.error('Error searching posts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Filter posts
router.get('/filter', async (req, res) => {
    try {
        const {
            tags,
            dateFrom,
            dateTo,
            minUpvotes,
            maxUpvotes,
            minViews,
            maxViews,
            sortBy = 'created_at',
            order = 'DESC',
            page = 1,
            limit = 10
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // Build WHERE clause
        let whereConditions = [];
        let params = [];

        if (tags) {
            const tagList = Array.isArray(tags) ? tags : [tags];
            const tagPlaceholders = tagList.map(() => '?').join(',');
            whereConditions.push(`p.id IN (
                SELECT pt.post_id 
                FROM post_tags pt 
                JOIN tags t ON pt.tag_id = t.id 
                WHERE t.name IN (${tagPlaceholders})
            )`);
            params.push(...tagList);
        }

        if (dateFrom) {
            whereConditions.push('p.created_at >= ?');
            params.push(dateFrom);
        }

        if (dateTo) {
            whereConditions.push('p.created_at <= ?');
            params.push(dateTo);
        }

        if (minUpvotes) {
            whereConditions.push('p.upvotes >= ?');
            params.push(parseInt(minUpvotes));
        }

        if (maxUpvotes) {
            whereConditions.push('p.upvotes <= ?');
            params.push(parseInt(maxUpvotes));
        }

        if (minViews) {
            whereConditions.push('p.views >= ?');
            params.push(parseInt(minViews));
        }

        if (maxViews) {
            whereConditions.push('p.views <= ?');
            params.push(parseInt(maxViews));
        }

        const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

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
                GROUP_CONCAT(DISTINCT t.name) as tags,
                GROUP_CONCAT(DISTINCT t.color) as tag_colors,
                COUNT(DISTINCT r.id) as reply_count
            FROM posts p
            LEFT JOIN users u ON p.user_id = u.id
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            LEFT JOIN replies r ON p.id = r.post_id
            ${whereClause}
            GROUP BY p.id
            ORDER BY p.${finalSort} ${finalOrder}
            LIMIT ? OFFSET ?
        `, [...params, parseInt(limit), offset]);

        // Get total count for pagination
        const totalResult = await database.get(`
            SELECT COUNT(DISTINCT p.id) as total
            FROM posts p
            LEFT JOIN post_tags pt ON p.id = pt.post_id
            LEFT JOIN tags t ON pt.tag_id = t.id
            ${whereClause}
        `, params);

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
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            },
            filters: {
                tags,
                dateFrom,
                dateTo,
                minUpvotes,
                maxUpvotes,
                minViews,
                maxViews,
                sortBy: finalSort,
                order: finalOrder
            }
        });
    } catch (error) {
        console.error('Error filtering posts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get all available tags
router.get('/tags', async (req, res) => {
    try {
        const tags = await database.all(`
            SELECT t.*, COUNT(pt.post_id) as post_count
            FROM tags t
            LEFT JOIN post_tags pt ON t.id = pt.tag_id
            GROUP BY t.id
            ORDER BY post_count DESC, t.name ASC
        `);

        res.json({ tags });
    } catch (error) {
        console.error('Error fetching tags:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
