import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import { verifyToken } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const { conversationId } = params;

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

    // Get story outline by conversation ID
    const storyOutline = await StoryOutline.findOne({
      conversationId,
      userId: decoded.userId,
    });

    if (!storyOutline) {
      return NextResponse.json(
        { error: 'Story outline not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: storyOutline,
    });
  } catch (error) {
    console.error('Fetch story outline error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
