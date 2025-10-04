# Forums Application - Complete Setup Guide

## 🚀 Quick Setup (Recommended)

### For Windows Users:
```bash
git clone <your-repo-url>
cd forums-app
npm install
.\start.bat
```

### For macOS/Linux Users:
```bash
git clone <your-repo-url>
cd forums-app
npm install
chmod +x start.sh
./start.sh
```

### For PowerShell Users:
```powershell
git clone <your-repo-url>
cd forums-app
npm install
.\start.ps1
```

## 📋 Prerequisites

Before setting up the Forums application, ensure you have:

1. **Node.js** (v16 or higher)
   - Download: https://nodejs.org/
   - Verify installation: `node --version`

2. **Git** (for cloning)
   - Download: https://git-scm.com/
   - Verify installation: `git --version`

3. **Web Browser** (Chrome, Firefox, Safari, Edge)

## 📦 Detailed Setup Instructions

### Step 1: Clone the Repository
```bash
git clone <your-github-repository-url>
cd forums-app
```

### Step 2: Install Dependencies
```bash
npm install
```

This will install all required packages including:
- Express.js (backend framework)
- SQLite3 (database)
- JWT (authentication)
- Multer (file uploads)
- Bad-words (content filtering)
- And more...

### Step 3: Start the Application

#### Option A: Automated Start (Recommended)

**Windows:**
```bash
.\start.bat
```

**macOS/Linux:**
```bash
chmod +x start.sh
./start.sh
```

**PowerShell:**
```powershell
.\start.ps1
```

#### Option B: Manual Start

**Terminal 1 - Backend Server:**
```bash
npm run dev
```

**Terminal 2 - Frontend Server:**
```bash
npx http-server client -p 3000 -c-1
```

### Step 4: Access the Application

1. **Frontend**: http://localhost:3000
2. **Backend API**: http://localhost:5000/api
3. **Health Check**: http://localhost:5000/api/health

## 🗄️ Database Setup

The application uses SQLite and automatically:
- Creates the database file (`server/database/forums.db`)
- Sets up all required tables (users, posts, replies, tags, etc.)
- Inserts sample data for testing
- Creates necessary indexes for performance

**No manual database setup required!**

## 👥 Default Test Accounts

The application comes with pre-configured test accounts:

| Username | Email | Password | Description |
|----------|-------|----------|-------------|
| john_doe | john@example.com | password123 | Sample user |
| jane_smith | jane@example.com | password123 | Sample user |
| tech_guru | guru@example.com | password123 | Sample user |
| test_user | test@example.com | 123456 | Simple password |

## 🔧 Configuration

### Environment Variables (Optional)

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=5000
JWT_SECRET=your-secret-key-here

# Database Configuration
DB_PATH=./server/database/forums.db

# Upload Configuration
UPLOAD_DIR=./server/uploads
MAX_FILE_SIZE=10485760
```

### Port Configuration

Default ports:
- **Backend**: 5000
- **Frontend**: 3000

To change ports, modify:
- Backend: `server/server.js` (line with `app.listen`)
- Frontend: Use different port with http-server: `npx http-server client -p 8080`

## 🛠️ Troubleshooting

### Common Issues and Solutions

#### 1. Port Already in Use
```bash
# Windows
taskkill /f /im node.exe

# macOS/Linux
pkill node

# Or use different ports
npx http-server client -p 8080 -c-1
```

#### 2. Database Issues
```bash
# Delete database and restart (will recreate automatically)
rm server/database/forums.db  # macOS/Linux
del server\database\forums.db  # Windows
```

#### 3. Missing Dependencies
```bash
# Reinstall all dependencies
rm -rf node_modules package-lock.json  # macOS/Linux
rmdir /s node_modules & del package-lock.json  # Windows
npm install
```

#### 4. Permission Issues (macOS/Linux)
```bash
chmod +x start.sh
chmod +x start.ps1
```

#### 5. File Upload Issues
```bash
# Ensure upload directory exists
mkdir -p server/uploads  # macOS/Linux
mkdir server\uploads  # Windows
```

## 🧪 Testing the Application

### Basic Functionality Test:

1. **Registration**: Create a new account
2. **Login**: Sign in with test account
3. **Create Post**: Add a text post
4. **Upload Media**: Try image/video upload
5. **Voting**: Upvote/downvote posts
6. **Replies**: Add replies to posts
7. **Search**: Use search functionality
8. **Filters**: Apply tag/date filters

### API Testing:

```bash
# Health check
curl http://localhost:5000/api/health

# Get posts
curl http://localhost:5000/api/posts

# Get specific post
curl http://localhost:5000/api/posts/1
```

## 📁 Project Structure

```
forums-app/
├── client/                 # Frontend files
│   ├── css/               # Stylesheets
│   ├── js/                # JavaScript files
│   ├── index.html         # Main HTML file
│   └── assets/            # Static assets
├── server/                # Backend files
│   ├── database/          # Database files
│   ├── routes/            # API routes
│   ├── uploads/           # File uploads
│   └── server.js          # Main server file
├── start.bat              # Windows start script
├── start.sh               # Unix start script
├── start.ps1              # PowerShell start script
├── package.json           # Dependencies
└── README.md              # Documentation
```

## 🚀 Deployment

### Local Development
- Use the provided start scripts
- Both servers run on localhost

### Production Deployment
- Set environment variables
- Use process manager (PM2)
- Configure reverse proxy (Nginx)
- Set up SSL certificates

## 📞 Support

If you encounter issues:

1. Check this setup guide
2. Review the troubleshooting section
3. Check the console for error messages
4. Ensure all prerequisites are installed
5. Try deleting `node_modules` and reinstalling

## 🎉 Success!

If everything is working correctly, you should see:
- Forums application running at http://localhost:3000
- Sample posts and users loaded
- All features functional (posting, voting, search, etc.)
- No errors in the browser console

**Enjoy using the Forums application!** 🎊
