# User Management & Admin Features

## Overview
Your chat application now includes comprehensive user management and admin features to view all users, conversations, and chat data in your MongoDB Atlas database.

## Features

### 1. **Chat Tab** (Default)
- Send messages to AI
- View conversation history
- Manage individual conversations
- Generate Wild West storytelling content

### 2. **Users Tab**
- View all registered users
- See user details (name, email, creation date)
- Simple table format for quick overview

### 3. **Admin Tab** (New!)
- **Statistics Dashboard**: Real-time counts of users, conversations, and messages
- **Users Table**: Complete user information
- **Conversations Table**: All conversations across all users
- **Data Analytics**: Active users count and engagement metrics

## How to Access

1. **Start your application**: `npm run dev`
2. **Sign up or log in** to your account
3. **Look for the tab navigation** in the top-right header:
   - **Chat** - Your main chat interface
   - **Users** - Simple users list
   - **Admin** - Comprehensive dashboard

## Database Collections

Your MongoDB Atlas cluster now stores data in these collections:

### `users` Collection
```javascript
{
  _id: ObjectId,
  email: "user@example.com",
  name: "User Name",
  password: "hashed_password",
  createdAt: Date,
  updatedAt: Date
}
```

### `conversations` Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId, // References user
  title: "Conversation title",
  createdAt: Date,
  updatedAt: Date
}
```

### `chats` Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId, // References user
  conversationId: ObjectId, // References conversation
  question: "User message",
  answer: "AI response",
  timestamp: Date
}
```

## API Endpoints

### `/api/users` - GET
- **Purpose**: Fetch all users
- **Authentication**: Required (JWT token)
- **Response**: List of users (excluding passwords)

### `/api/conversations` - GET
- **Purpose**: Fetch all conversations
- **Authentication**: Required (JWT token)
- **Response**: List of conversations

### `/api/chat` - GET
- **Purpose**: Fetch chat messages
- **Authentication**: Required (JWT token)
- **Query Parameters**: `conversationId` (optional)
- **Response**: List of chat messages

## Security Features

- **JWT Authentication**: All admin endpoints require valid tokens
- **Password Protection**: User passwords are hashed and never exposed
- **User Isolation**: Users can only see their own data in chat view
- **Admin Access**: Admin view shows all data for monitoring purposes

## Usage Examples

### View All Users
1. Click the **Users** tab
2. See a clean table of all registered users
3. View creation dates and email addresses

### Monitor System Activity
1. Click the **Admin** tab
2. View real-time statistics:
   - Total registered users
   - Total conversations created
   - Total messages exchanged
   - Active users (users who have sent messages)

### Track User Engagement
1. Use the **Admin** tab to see:
   - Which users are most active
   - Conversation patterns
   - System usage statistics

## Troubleshooting

### No Data Showing?
1. **Check your `.env.local` file** - ensure MongoDB connection string is correct
2. **Verify MongoDB Atlas connection** - check if your cluster is accessible
3. **Check browser console** - look for any error messages
4. **Verify JWT token** - ensure you're logged in

### Permission Errors?
1. **Ensure you're logged in** - check if you have a valid JWT token
2. **Check token expiration** - tokens expire after 7 days
3. **Verify database permissions** - ensure your Atlas user has read access

## Future Enhancements

Potential features to add:
- User role management (Admin, User, Moderator)
- User activity logs
- Conversation analytics
- Export data functionality
- User search and filtering
- Bulk user operations

## Support

If you encounter issues:
1. Check the browser console for error messages
2. Verify your MongoDB Atlas connection
3. Ensure all environment variables are set correctly
4. Check that your JWT token is valid and not expired
