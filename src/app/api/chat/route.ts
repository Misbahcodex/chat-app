import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Chat from '@/models/Chat';
import Conversation from '@/models/Conversation';
import { generateResponse } from '@/lib/gemini';
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const {
      question,
      conversationId,
      storyTitle,
      systemPrompt,
      mode,
      scriptHeadingName,
      scriptHeadingDescription,
      scriptTargetWords,
      nextHeadingName,
    } = await request.json();

    if (!question || typeof question !== 'string') {
      return NextResponse.json(
        { error: 'Question is required and must be a string' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API key not configured' },
        { status: 500 }
      );
    }

    // Get token from header
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Connect to MongoDB
    await connectDB();

    let currentConversationId = conversationId;

    // If no conversation ID provided, create a new conversation
    if (!currentConversationId) {
      const conversation = new Conversation({
        userId: decoded.userId,
        title: question.substring(0, 50) + (question.length > 50 ? '...' : ''),
      });
      await conversation.save();
      currentConversationId = conversation._id;
    }

    // Generate response from Gemini
    const answer = await generateResponse(question, {
      storyTitle,
      overridePrompt: systemPrompt,
      mode,
      scriptHeadingName,
      scriptHeadingDescription,
      scriptTargetWords,
      nextHeadingName,
    });

    // Save to database
    const chat = new Chat({
      userId: decoded.userId,
      conversationId: currentConversationId,
      question,
      answer,
      timestamp: new Date(),
    });

    await chat.save();

    // Update conversation title if it's the first message
    if (!conversationId) {
      await Conversation.findByIdAndUpdate(currentConversationId, {
        title: question.substring(0, 50) + (question.length > 50 ? '...' : ''),
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        _id: chat._id,
        question,
        answer,
        timestamp: chat.timestamp.toISOString(),
        conversationId: currentConversationId,
      },
    });
  } catch (error) {
    console.error('Error in chat API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');

    // Get token from header
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Connect to MongoDB
    await connectDB();

    const query: { userId: string; conversationId?: string } = { userId: decoded.userId };
    if (conversationId) {
      query.conversationId = conversationId;
    }

    // Get chat history
    const chats = await Chat.find(query).sort({ timestamp: -1 }).limit(50);

    return NextResponse.json({
      success: true,
      data: chats.map(chat => ({
        _id: chat._id,
        question: chat.question,
        answer: chat.answer,
        timestamp: chat.timestamp.toISOString(),
        conversationId: chat.conversationId,
      })),
    });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
