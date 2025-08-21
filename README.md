# AI Chat Application

A modern Next.js chat application with user authentication, conversation management, and Google's Gemini AI API integration.

## Features

- 🔐 **User Authentication**: Secure login/signup system with JWT tokens
- 🤖 **AI-powered Chat**: Google Gemini 2.5 Flash API integration
- 💾 **Persistent Storage**: MongoDB database with user-specific data
- 💬 **Conversation Management**: Multiple chat conversations with sidebar navigation
- 🎨 **Modern UI**: Responsive design with Tailwind CSS
- ⚡ **Real-time Chat**: Instant message updates and auto-scroll
- 📱 **Mobile-friendly**: Responsive design for all devices
- 🔄 **Auto-save**: Conversations are automatically saved and organized
- 👤 **User Profiles**: Personalized experience with user accounts

## Prerequisites

- Node.js 18+ 
- MongoDB (local or cloud)
- Google Gemini API key

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd chat-app
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the root directory:

```bash
cp env.example .env.local
```

Edit `.env.local` and add your configuration:

```env
# MongoDB Connection String
MONGODB_URI=mongodb://localhost:27017/chatboat

# Gemini API Key
GEMINI_API_KEY=your_actual_gemini_api_key_here

# JWT Secret (for authentication)
JWT_SECRET=your_secure_jwt_secret_here
```

### 3. Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key and paste it in your `.env.local` file

### 4. MongoDB Setup

#### Option A: Local MongoDB
1. Install MongoDB locally
2. Start MongoDB service
3. Create a database named `chatboat`
4. The app will automatically create the necessary collections

#### Option B: MongoDB Atlas (Cloud)
1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Create a new cluster
3. Get your connection string
4. Replace the MONGODB_URI in `.env.local`

### 5. Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How to Use

### 1. Create an Account
- Click "Create a new account" on the login page
- Fill in your name, email, and password
- Your account will be created and you'll be automatically logged in

### 2. Start Chatting
- Click "New Conversation" to start a fresh chat
- Type your question in the text field
- The AI will respond using Gemini API
- Your conversation is automatically saved

### 3. Manage Conversations
- Use the sidebar to switch between different conversations
- Each conversation is saved separately
- Conversations are organized by date and time

### 4. Logout
- Click the "Logout" button in the top-right corner
- You'll be redirected to the login page

## Project Structure

```
chat-app/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.ts          # Login API
│   │   │   │   └── signup/route.ts         # Signup API
│   │   │   ├── chat/route.ts               # Chat API
│   │   │   └── conversations/route.ts      # Conversations API
│   │   ├── page.tsx                        # Main page
│   │   └── layout.tsx                      # App layout
│   ├── components/
│   │   ├── AuthPage.tsx                    # Authentication page
│   │   ├── LoginForm.tsx                   # Login form
│   │   ├── SignupForm.tsx                  # Signup form
│   │   ├── ChatComponent.tsx               # Main chat interface
│   │   └── ConversationSidebar.tsx         # Conversation sidebar
│   ├── contexts/
│   │   └── AuthContext.tsx                 # Authentication context
│   ├── lib/
│   │   ├── mongodb.ts                      # Database connection
│   │   ├── gemini.ts                       # Gemini API utility
│   │   └── auth.ts                         # Authentication utilities
│   ├── models/
│   │   ├── User.ts                         # User model
│   │   ├── Conversation.ts                 # Conversation model
│   │   └── Chat.ts                         # Chat message model
│   └── types/
│       └── index.ts                        # TypeScript types
├── .env.local                              # Environment variables
└── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create a new user account
- `POST /api/auth/login` - User login

### Conversations
- `GET /api/conversations` - Get user's conversations
- `POST /api/conversations` - Create a new conversation

### Chat
- `POST /api/chat` - Send a message and get AI response
- `GET /api/chat` - Get chat history for a conversation

## Database Collections

The application automatically creates these collections:

1. **`users`** - User accounts and authentication data
2. **`conversations`** - User conversation metadata
3. **`chats`** - Individual chat messages linked to conversations

## Technologies Used

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Node.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT tokens with bcrypt password hashing
- **AI**: Google Gemini 2.5 Flash API
- **Styling**: Tailwind CSS

## Security Features

- **Password Hashing**: All passwords are hashed using bcrypt
- **JWT Authentication**: Secure token-based authentication
- **User Isolation**: Each user can only access their own data
- **Input Validation**: All user inputs are validated and sanitized

## Customization

### Styling
The app uses Tailwind CSS. You can customize the design by modifying the classes in the component files.

### AI Model
To use a different Gemini model, modify the model name in `src/lib/gemini.ts`:

```typescript
const response = await ai.models.generateContent({
  model: "gemini-2.5-pro", // Change model here
  contents: question,
});
```

### Database Schema
To add more fields to users, conversations, or chat messages, modify the respective model files.

## Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Check if JWT_SECRET is set in `.env.local`
   - Verify MongoDB connection
   - Ensure all required environment variables are set

2. **MongoDB Connection Error**
   - Check if MongoDB is running
   - Verify your connection string in `.env.local`
   - Ensure network access if using MongoDB Atlas

3. **Gemini API Error**
   - Verify your API key is correct
   - Check if you have sufficient API quota
   - Ensure the API key has proper permissions

4. **Build Errors**
   - Run `npm install` to ensure all dependencies are installed
   - Check TypeScript errors with `npm run build`

## License

MIT License - feel free to use this project for your own applications!
