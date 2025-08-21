import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import { generateResponse } from '@/lib/gemini';
import { verifyToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Check if Gemini API key is available
    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY environment variable is not set');
      return NextResponse.json(
        { error: 'Gemini API key not configured' },
        { status: 500 }
      );
    }

    const { storyTitle } = await request.json();

    if (!storyTitle) {
      return NextResponse.json(
        { error: 'Story title is required' },
        { status: 400 }
      );
    }

    // Get token from header
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 400 }
      );
    }

    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 400 }
      );
    }

    // Connect to MongoDB
    await connectDB();

    // Auto-generate user prompt based on story title
    const autoUserPrompt = `Create a compelling Wild West story titled "${storyTitle}". This should be an emotional, family-focused narrative with authentic Wild West elements including saloons, dusty streets, horse-drawn carriages, and regional dialects. Include high-stakes conflicts, romantic subplots, action sequences like gunfights and chases, and moral dilemmas. The story should have 3-5 main characters with distinct personalities and character arcs involving redemption, revenge, love, and betrayal. Start with a powerful hook and build suspense throughout with emotional peaks and mini-cliffhangers. Make it impossible to stop watching with authentic period details and vivid sensory descriptions.`;

    console.log('Generating outline for:', storyTitle);
    console.log('Using prompt:', autoUserPrompt);

    try {
      // Generate outline using Gemini with 'outline' mode
      const outline = await generateResponse(autoUserPrompt, { 
        mode: 'outline',
        storyTitle: storyTitle.trim()
      });

      if (!outline || outline.trim().length === 0) {
        throw new Error('No outline generated from Gemini API');
      }

      console.log('Raw Gemini response length:', outline.length);
      console.log('Raw Gemini response (first 1000 chars):', outline.substring(0, 1000));
      console.log('Raw Gemini response (last 500 chars):', outline.substring(Math.max(0, outline.length - 500)));

      // Count headings from the generated outline
      const headingCount = (outline.match(/^\d+\.\s+/gm) || []).length;
      console.log('Total headings found:', headingCount);

      // Create story outline document as parent (parentId: null)
      const storyOutline = new StoryOutline({
        userId: decoded.userId,
        parentId: null, // Parent document
        storyTitle,
        outline: outline, // Store the original Gemini output
        totalHeadings: headingCount,
        status: 'outline',
      });

      await storyOutline.save();
      console.log('Story outline saved to database with ID:', storyOutline._id);

      return NextResponse.json({
        success: true,
        data: {
          _id: storyOutline._id,
          storyTitle,
          outline: outline,
          totalHeadings: headingCount,
          status: storyOutline.status,
          completedHeadings: 0,
          createdAt: storyOutline.createdAt,
        },
      });
    } catch (geminiError) {
      console.error('Gemini API error:', geminiError);
      
      // Check if it's a rate limit error
      if (geminiError instanceof Error && 
          (geminiError.message.includes('429') || 
           geminiError.message.includes('rate limit') || 
           geminiError.message.includes('quota'))) {
        return NextResponse.json(
          { error: 'Gemini API rate limit reached. Please wait a few minutes and try again.' },
          { status: 429 }
        );
      }
      
      throw new Error(`Gemini API error: ${geminiError instanceof Error ? geminiError.message : 'Unknown error'}`);
    }
  } catch (error) {
    console.error('Generate outline error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
