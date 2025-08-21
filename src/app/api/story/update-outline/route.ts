import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import { verifyToken } from '@/lib/auth';

export async function PUT(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ success: false, error: 'No token provided' }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
    }

    const { storyOutlineId, outline } = await request.json();

    if (!storyOutlineId || !outline) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields: storyOutlineId, outline' 
      }, { status: 400 });
    }

    await connectDB();

    // Update the story outline
    const updatedOutline = await StoryOutline.findByIdAndUpdate(
      storyOutlineId,
      { 
        outline: outline,
        updatedAt: new Date()
      },
      { new: true }
    );

    if (!updatedOutline) {
      return NextResponse.json({ 
        success: false, 
        error: 'Story outline not found' 
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        outline: updatedOutline.outline,
        updatedAt: updatedOutline.updatedAt
      }
    });

  } catch (error) {
    console.error('Error updating outline:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
