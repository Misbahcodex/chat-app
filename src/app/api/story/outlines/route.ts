import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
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

    // Find all story outlines for this user (parent documents)
    const storyOutlines = await StoryOutline.find({
      userId: decoded.userId,
      parentId: null // Only parent documents
    }).sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      data: storyOutlines,
    });

  } catch (error) {
    console.error('Error fetching story outlines:', error);
    return NextResponse.json(
      { error: 'Failed to fetch story outlines' },
      { status: 500 }
    );
  }
}
