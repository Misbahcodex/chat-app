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

    const { storyOutlineId, headingNumber, scriptContent } = await request.json();

    if (!storyOutlineId || !headingNumber || !scriptContent) {
      return NextResponse.json({ 
        success: false, 
        error: 'Missing required fields: storyOutlineId, headingNumber, scriptContent' 
      }, { status: 400 });
    }

    await connectDB();

    // Find the script for this heading
    const script = await StoryScript.findOne({ 
      parentId: storyOutlineId, 
      headingNumber: headingNumber 
    });

    if (!script) {
      return NextResponse.json({ 
        success: false, 
        error: 'Script not found for this heading' 
      }, { status: 404 });
    }

    // Generate 3 new picture prompts
    const prompts = [];
    for (let promptNumber = 1; promptNumber <= 3; promptNumber++) {
      try {
        const prompt = await generateResponse(
          `Generate an image generation prompt for this Wild West scene`,
          {
            mode: 'picture_prompt',
            storyTitle: script.headingName,
            headingName: script.headingName,
            headingDescription: script.headingDescription,
            promptNumber: promptNumber,
            scriptContent: scriptContent
          }
        );

        if (prompt) {
          prompts.push({
            promptName: `Prompt ${promptNumber}`,
            promptText: prompt,
            promptNumber: promptNumber,
            imageUrl: null
          });
        }
      } catch (error) {
        console.error(`Error generating prompt ${promptNumber}:`, error);
        // Generate fallback prompt
        const fallbackPrompt = generateFallbackPrompt(script.headingName, scriptContent, promptNumber);
        prompts.push({
          promptName: `Prompt ${promptNumber}`,
          promptText: fallbackPrompt,
          promptNumber: promptNumber,
          imageUrl: null
        });
      }
    }

    if (prompts.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Failed to generate any picture prompts' 
      }, { status: 500 });
    }

    // Update the script with new image prompts
    const updatedScript = await StoryScript.findByIdAndUpdate(
      script._id,
      { 
        imagePrompts: prompts,
        updatedAt: new Date()
      },
      { new: true }
    );

    return NextResponse.json({
      success: true,
      data: {
        prompts: prompts,
        updatedAt: updatedScript?.updatedAt
      }
    });

  } catch (error) {
    console.error('Error regenerating picture prompts:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

// Fallback prompt generator
function generateFallbackPrompt(headingName: string, scriptContent: string, promptNumber: number): string {
  const shotTypes = {
    1: 'Wide Shot',
    2: 'Medium Shot',
    3: 'Close-up Shot'
  };
  const shotType = shotTypes[promptNumber as keyof typeof shotTypes] || 'Shot';
  const words = scriptContent.split(' ').slice(0, 20).join(' ');
  return `Cinematic ${shotType} of a Wild West scene: ${headingName}. ${words}. Dramatic lighting, authentic period details, cinematic composition, high quality, detailed, photorealistic.`;
}
