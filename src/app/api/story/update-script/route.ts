import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryScript from '@/models/StoryScript';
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

    const { scriptId, scriptContent, imagePrompts } = await request.json();

    if (!scriptId || (!scriptContent && !imagePrompts)) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields: scriptId and either scriptContent or imagePrompts' 
      }, { status: 400 });
    }

    await connectDB();

    // Prepare update object
    const updateData: any = { updatedAt: new Date() };
    
    if (scriptContent) {
      // Count words in the new script content
      const wordCount = scriptContent.split(/\s+/).length;
      updateData.scriptContent = scriptContent;
      updateData.wordCount = wordCount;
    }
    
    if (imagePrompts) {
      updateData.imagePrompts = imagePrompts;
    }

    // Update the script
    const updatedScript = await StoryScript.findByIdAndUpdate(
      scriptId,
      updateData,
      { new: true }
    );

    if (!updatedScript) {
      return NextResponse.json({ 
        success: false, 
        error: 'Script not found' 
      }, { status: 404 });
    }

    const responseData: any = { updatedAt: updatedScript?.updatedAt };
    
    if (scriptContent) {
      responseData.scriptContent = updatedScript?.scriptContent;
      responseData.wordCount = updatedScript?.wordCount;
    }
    
    if (imagePrompts) {
      responseData.imagePrompts = updatedScript?.imagePrompts;
    }

    return NextResponse.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('Error updating script:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
