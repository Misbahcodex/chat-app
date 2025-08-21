import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryScript from '@/models/StoryScript';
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

    const { 
      storyOutlineId, 
      headingName, 
      headingDescription, 
      targetWordCount, 
      headingNumber, 
      userChanges,
      existingScriptId 
    } = await request.json();

    if (!storyOutlineId || !headingName || !headingDescription || !targetWordCount || !headingNumber) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields' 
      }, { status: 400 });
    }

    await connectDB();

    // Find the existing script
    const existingScript = await StoryScript.findById(existingScriptId);
    if (!existingScript) {
      return NextResponse.json({ 
        success: false, 
        error: 'Script not found' 
      }, { status: 404 });
    }

    // Create a custom prompt that includes user changes
    const customPrompt = userChanges 
      ? `Regenerate the voiceover script for "${headingName}" with the following changes: ${userChanges}. Keep the same word count and style.`
      : `Regenerate the voiceover script for "${headingName}" with the same theme and style.`;

    // Generate new script using Gemini
    const newScript = await generateResponse(
      customPrompt,
      { 
        mode: 'script', 
        storyTitle: headingName,
        scriptHeadingName: headingName,
        scriptHeadingDescription: headingDescription,
        scriptTargetWords: targetWordCount
      }
    );

    if (!newScript) {
      return NextResponse.json({ 
        success: false, 
        error: 'Failed to generate new script' 
      }, { status: 500 });
    }

    // Count words in the new script
    const wordCount = newScript.split(/\s+/).length;

    // Update the existing script
    const updatedScript = await StoryScript.findByIdAndUpdate(
      existingScriptId,
      { 
        scriptContent: newScript,
        wordCount: wordCount,
        updatedAt: new Date()
      },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      data: {
        _id: updatedScript?._id,
        scriptContent: newScript,
        wordCount: wordCount,
        updatedAt: updatedScript?.updatedAt
      }
    });

  } catch (error) {
    console.error('Error regenerating script:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
