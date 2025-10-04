# Forums Application

A comprehensive Reddit-like forums application with modern features including post creation, replies, trending posts, search, filtering, and more.

## Features

### Core Features
- **Post Creation**: Support for text, images, links, and videos
- **Post Metadata**: Title, description, views, tags, date/time, upvotes, hyperlinks
- **Reply System**: Full reply functionality with metadata
- **Trending Posts**: Top 5/10 posts by upvotes
- **Search**: Full-text search across all posts
- **Filtering**: Filter by date/time, tags, upvote count

### Bonus Features
- **JWT Authentication**: Secure user authentication
- **User Icons**: Avatar generation based on initials
- **Profanity Filter**: Automatic filtering of inappropriate content
- **Video Support**: Upload and playback video content
- **Caching**: Optimized data caching for performance

## Tech Stack

### Backend
- **Node.js** with Express.js framework
- **SQLite** database for data persistence
- **JWT** for authentication
- **Multer** for file uploads
- **Bad-words** for content filtering

### Frontend
- **Vanilla JavaScript** with modern ES6+ features
- **HTML5** with semantic markup
- **CSS3** with responsive design
- **Fetch API** for backend communication

### Database Design
- **Scalable schema** with proper indexing
- **Normalized tables** for optimal performance
- **Foreign key relationships** for data integrity

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run setup
   ```

3. Start the backend server:
   ```bash
   npm run dev
   ```

4. Start the frontend (in a new terminal):
   ```bash
   npm run client
   ```

5. Open your browser to `http://localhost:3000`

## API Endpoints

### Posts
- `GET /api/posts` - Get all posts with pagination
- `POST /api/posts` - Create a new post
- `GET /api/posts/:id` - Get a specific post
- `PUT /api/posts/:id` - Update a post
- `DELETE /api/posts/:id` - Delete a post
- `POST /api/posts/:id/upvote` - Upvote a post

### Replies
- `GET /api/posts/:id/replies` - Get replies for a post
- `POST /api/posts/:id/replies` - Add a reply to a post

### Search & Filter
- `GET /api/search?q=query` - Search posts
- `GET /api/posts/trending` - Get trending posts
- `GET /api/posts/filter` - Filter posts by criteria

### Authentication (Bonus)
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile

## Database Schema

The application uses a well-designed relational database schema optimized for scalability and performance.

## System Design

The application is designed to handle concurrent users with:
- **Efficient database queries** with proper indexing
- **Stateless backend** for horizontal scaling
- **Caching strategies** for frequently accessed data
- **File storage optimization** for media content

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details
