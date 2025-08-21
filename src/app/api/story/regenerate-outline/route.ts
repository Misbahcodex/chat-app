import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import { generateResponse } from '@/lib/gemini';
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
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

    const { storyOutlineId, storyTitle, userPrompt } = await request.json();

    if (!storyOutlineId || !storyTitle) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields: storyOutlineId, storyTitle' 
      }, { status: 400 });
    }

    await connectDB();

    // Find the existing story outline
    const existingOutline = await StoryOutline.findById(storyOutlineId);
    if (!existingOutline) {
      return NextResponse.json({ 
        success: false, 
        error: 'Story outline not found' 
      }, { status: 404 });
    }

    // Generate new outline using Gemini
    const newOutline = await generateResponse(
      userPrompt || 'Regenerate the story outline with the same theme and structure',
      { 
        mode: 'outline', 
        storyTitle 
      }
    );

    if (!newOutline) {
      return NextResponse.json({ 
        success: false, 
        error: 'Failed to generate new outline' 
      }, { status: 500 });
    }

    // Update the existing outline
    const updatedOutline = await StoryOutline.findByIdAndUpdate(
      storyOutlineId,
      { 
        outline: newOutline,
        updatedAt: new Date()
      },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      data: {
        outline: newOutline,
        updatedAt: updatedOutline?.updatedAt
      }
    });

  } catch (error) {
    console.error('Error regenerating outline:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
