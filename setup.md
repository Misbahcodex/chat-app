# Quick Setup Guide

## 1. Install Dependencies
```bash
npm install
```

## 2. Set up Environment Variables
Copy the example environment file and configure it:
```bash
cp env.example .env.local
```

Edit `.env.local` and add your:
- **MongoDB URI**: Either local MongoDB or MongoDB Atlas connection string
- **Gemini API Key**: Get it from [Google AI Studio](https://makersuite.google.com/app/apikey)

## 3. Start the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your chat application!

## 4. Test the Application
- Type a question in the text field
- Press Enter or click Send
- The AI will respond using Gemini API
- Your conversation history is saved in MongoDB

## Troubleshooting
- Make sure MongoDB is running (if using local MongoDB)
- Verify your Gemini API key is correct
- Check the browser console for any errors
