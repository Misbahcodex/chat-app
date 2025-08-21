import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryScript from '@/models/StoryScript';
import { verifyToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storyOutlineId = searchParams.get('storyOutlineId');

    if (!storyOutlineId) {
      return NextResponse.json(
        { error: 'Story outline ID is required' },
        { status: 400 }
      );
    }

    // Get token from header
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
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

    // Get all story scripts with image prompts for this story outline
    const storyScripts = await StoryScript.find({ 
      parentId: storyOutlineId,
      userId: decoded.userId,
      imagePrompts: { $exists: true, $ne: [] } // Only scripts that have image prompts
    }).sort({ headingNumber: 1 });

    // Group prompts by heading
    const promptsByHeading = storyScripts.map(script => ({
      headingNumber: script.headingNumber,
      headingName: script.headingName,
      prompts: script.imagePrompts.map((prompt: any) => ({
        promptName: prompt.promptName,
        promptText: prompt.promptText,
        promptNumber: prompt.promptNumber,
        imageUrl: prompt.imageUrl,
      })).sort((a: any, b: any) => a.promptNumber - b.promptNumber)
    }));

    const totalPrompts = storyScripts.reduce((total, script) => total + script.imagePrompts.length, 0);

    return NextResponse.json({
      success: true,
      data: {
        storyOutlineId,
        totalPrompts,
        totalHeadings: promptsByHeading.length,
        promptsByHeading
      },
    });

  } catch (error) {
    console.error('Fetch picture prompts error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
