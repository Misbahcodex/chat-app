import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import StoryScript from '@/models/StoryScript';
import { generateResponse } from '@/lib/gemini';
import { verifyToken } from '@/lib/auth';

// Interface for extracted headings
interface Heading {
  number: number;
  name: string;
  wordCount: number;
  description: string;
}

// Function to extract headings from outline text
function extractHeadingsFromOutline(outline: string): Heading[] {
  const headings: Heading[] = [];
  
  // Look for numbered headings (1., 2., 3., etc.)
  const numberedHeadingPattern = /^(\d+)\.\s+([^[]+)\[Word Count:\s*(\d+)\]/gm;
  let match;
  
  while ((match = numberedHeadingPattern.exec(outline)) !== null) {
    const headingNumber = parseInt(match[1]);
    const headingName = match[2].trim();
    const wordCount = parseInt(match[3]);
    
    // Extract description from the content following this heading
    let description = headingName;
    
    // Look for the next heading to extract content between headings
    const nextHeadingPattern = new RegExp(`\\n\\s*${headingNumber + 1}\\.\\s+`, 'g');
    const nextHeadingMatch = outline.match(nextHeadingPattern);
    
    if (nextHeadingMatch) {
      const currentHeadingStart = outline.indexOf(match[0]);
      const nextHeadingStart = outline.indexOf(nextHeadingMatch[0]);
      
      if (currentHeadingStart !== -1 && nextHeadingStart !== -1) {
        const headingContent = outline.substring(currentHeadingStart, nextHeadingStart);
        // Extract the first few lines as description
        const lines = headingContent.split('\n').slice(1, 4).join(' ').trim();
        if (lines) {
          description = lines.substring(0, 200) + (lines.length > 200 ? '...' : '');
        }
      }
    }
    
    headings.push({
      number: headingNumber,
      name: headingName,
      wordCount: wordCount,
      description: description,
    });
  }
  
  // Sort headings by number to ensure correct order
  headings.sort((a, b) => a.number - b.number);
  
  return headings;
}

export async function POST(request: NextRequest) {
  try {
    const { 
      storyOutlineId, 
      headingName, 
      headingDescription, 
      targetWordCount, 
      headingNumber
    } = await request.json();

    if (!storyOutlineId || !headingName || !headingDescription || !targetWordCount || !headingNumber) {
      return NextResponse.json(
        { error: 'Story outline ID, heading name, description, target word count, and heading number are required' },
        { status: 400 }
      );
    }

    // Get token from header
    const authHeader = request.headers.get('authorization');
    console.log('Auth header received:', authHeader ? `${authHeader.substring(0, 30)}...` : 'NO HEADER');
    
    const token = authHeader?.replace('Bearer ', '');
    if (!token) {
      console.error('No token provided in request');
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    console.log('Token extracted:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');

    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      console.error('Token verification failed for token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    console.log('Token verified successfully for user:', decoded.userId);

    // Connect to MongoDB
    await connectDB();

    try {
      // Get the story outline to verify it exists and find next heading
      const storyOutline = await StoryOutline.findById(storyOutlineId);
      if (!storyOutline) {
        return NextResponse.json(
          { error: 'Story outline not found' },
          { status: 404 }
        );
      }

      // Extract headings to find the next heading name
      const headings = extractHeadingsFromOutline(storyOutline.outline);
      const currentHeading = headings.find(h => h.number === headingNumber);
      const nextHeading = headings.find(h => h.number === headingNumber + 1);
      const nextHeadingName = nextHeading ? nextHeading.name : 'The Next Chapter';

      console.log(`Generating script for heading ${headingNumber}: "${headingName}"`);

      // Generate script using Gemini with 'script' mode
      const scriptContent = await generateResponse(
        `Generate a voiceover script for: ${headingName}`,
        {
          mode: 'script',
          storyTitle: storyOutline.storyTitle,
          scriptHeadingName: headingName,
          scriptHeadingDescription: headingDescription,
          scriptTargetWords: targetWordCount,
          nextHeadingName: nextHeadingName,
        }
      );

      if (!scriptContent || scriptContent.trim().length === 0) {
        throw new Error('No script generated from Gemini API');
      }

      // Count words in the script content
      const wordCount = scriptContent.trim().split(/\s+/).length;

      console.log(`Script generated successfully for heading ${headingNumber}, word count: ${wordCount}`);

      // Create story script document as child (parentId: storyOutlineId)
      const storyScript = new StoryScript({
        userId: decoded.userId,
        parentId: storyOutlineId, // Child document pointing to parent StoryOutline
        headingName: headingName,
        headingDescription: headingDescription,
        scriptContent: scriptContent, // Store the original Gemini output
        wordCount,
        targetWordCount,
        headingNumber,
        status: 'generated',
      });

      await storyScript.save();
      console.log('Story script saved to database with ID:', storyScript._id);

      // Update story outline to increment completed headings
      await StoryOutline.findByIdAndUpdate(storyOutlineId, {
        $inc: { completedHeadings: 1 },
        status: 'in_progress',
      });

      return NextResponse.json({
        success: true,
        data: {
          _id: storyScript._id,
          headingName: storyScript.headingName,
          headingDescription: storyScript.headingDescription,
          scriptContent: storyScript.scriptContent,
          wordCount: storyScript.wordCount,
          targetWordCount: storyScript.targetWordCount,
          headingNumber: storyScript.headingNumber,
          status: storyScript.status,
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
    console.error('Generate script error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


