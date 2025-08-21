import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryScript from '@/models/StoryScript';
import { verifyToken } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ storyOutlineId: string }> }
) {
  try {
    const { storyOutlineId } = await params;

    // Get token from header
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Verify token
    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Connect to MongoDB
    await connectDB();

    // Find all story scripts for this story outline and user (child documents)
    const storyScripts = await StoryScript.find({
      parentId: storyOutlineId,
      userId: decoded.userId
    }).sort({ headingNumber: 1 });

    return NextResponse.json({
      success: true,
      data: storyScripts,
    });

  } catch (error) {
    console.error('Error fetching story scripts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch story scripts' },
      { status: 500 }
    );
  }
}
