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

## Installation & Setup

### Prerequisites
- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **Git** - [Download here](https://git-scm.com/)

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd forums-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Quick Start (Recommended)**
   
   **For Windows:**
   ```bash
   .\start.bat
   ```
   
   **For macOS/Linux:**
   ```bash
   ./start.sh
   ```
   
   **Or using PowerShell:**
   ```powershell
   .\start.ps1
   ```

4. **Manual Start (Alternative)**
   
   **Terminal 1 - Backend Server:**
   ```bash
   npm run dev
   ```
   
   **Terminal 2 - Frontend Server:**
   ```bash
   npx http-server client -p 3000 -c-1
   ```

5. **Access the Application**
   - Open your browser to: `http://localhost:3000`
   - Backend API available at: `http://localhost:5000/api`

### What Happens During Setup

1. **Database Initialization**: SQLite database is automatically created with all tables
2. **Sample Data**: Demo posts, users, and tags are inserted for testing
3. **File Structure**: Upload directories are created automatically
4. **Dependencies**: All required packages are installed

### Default Test Accounts

The application comes with pre-configured test accounts:

| Username | Email | Password | Role |
|----------|-------|----------|------|
| john_doe | john@example.com | password123 | User |
| jane_smith | jane@example.com | password123 | User |
| tech_guru | guru@example.com | password123 | User |
| test_user | test@example.com | 123456 | User |

### Troubleshooting

**Port Already in Use Error:**
```bash
# Kill existing Node processes
taskkill /f /im node.exe  # Windows
# or
pkill node  # macOS/Linux
```

**Database Issues:**
- Delete `server/database/forums.db` and restart the application
- The database will be recreated automatically

**Missing Dependencies:**
```bash
npm install
```

**Permission Issues (macOS/Linux):**
```bash
chmod +x start.sh
```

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
