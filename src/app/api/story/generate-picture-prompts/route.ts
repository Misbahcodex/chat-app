import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import StoryOutline from '@/models/StoryOutline';
import StoryScript from '@/models/StoryScript';
import { generateResponse } from '@/lib/gemini';
import { verifyToken } from '@/lib/auth';

// Fallback prompt generation function
function generateFallbackPrompt(headingName: string, scriptContent: string, promptNumber: number): string {
  const shotTypes = {
    1: 'Wide Shot',
    2: 'Medium Shot', 
    3: 'Close-up Shot'
  };
  
  const shotType = shotTypes[promptNumber as keyof typeof shotTypes] || 'Shot';
  
  // Extract key elements from the script content
  const words = scriptContent.split(' ').slice(0, 20).join(' '); // First 20 words
  
  return `Cinematic ${shotType} of a Wild West scene: ${headingName}. ${words}. Dramatic lighting, authentic period details, cinematic composition, high quality, detailed, photorealistic.`;
}

export async function POST(request: NextRequest) {
  try {
    const { storyOutlineId } = await request.json();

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

    try {
      // Get the story outline
      const storyOutline = await StoryOutline.findById(storyOutlineId);
      if (!storyOutline) {
        return NextResponse.json(
          { error: 'Story outline not found' },
          { status: 404 }
        );
      }

      // Get all scripts for this story outline
      const storyScripts = await StoryScript.find({ 
        parentId: storyOutlineId,
        userId: decoded.userId 
      }).sort({ headingNumber: 1 });

      if (storyScripts.length === 0) {
        return NextResponse.json(
          { error: 'No voiceover scripts found for this story outline' },
          { status: 400 }
        );
      }

      // Check if all headings have scripts
      const totalHeadings = storyOutline.totalHeadings;
      if (storyScripts.length < totalHeadings) {
        return NextResponse.json(
          { error: `Not all voiceover scripts are ready. ${storyScripts.length}/${totalHeadings} scripts completed.` },
          { status: 400 }
        );
      }

      // Check if prompts already exist for any script
      const scriptsWithPrompts = storyScripts.filter(script => script.imagePrompts && script.imagePrompts.length > 0);
      if (scriptsWithPrompts.length > 0) {
        return NextResponse.json(
          { error: 'Picture prompts already generated for this story outline' },
          { status: 400 }
        );
      }

      let totalPromptsGenerated = 0;

      // Generate 3 picture prompts for each heading and update the StoryScript
      for (const script of storyScripts) {
        const imagePrompts = [];
        
        console.log(`Starting to generate prompts for heading ${script.headingNumber}: ${script.headingName}`);
        
        for (let promptNum = 1; promptNum <= 3; promptNum++) {
          // Generate picture prompt using Gemini with retry logic
          let promptContent = '';
          let retryCount = 0;
          const maxRetries = 3;
          
          try {
            
            while (retryCount < maxRetries && (!promptContent || promptContent.trim().length === 0)) {
              try {
                console.log(`Attempting to generate prompt ${promptNum} for heading ${script.headingNumber} (attempt ${retryCount + 1})`);
                
                console.log(`Calling Gemini API with mode: picture_prompt, heading: ${script.headingName}, promptNum: ${promptNum}`);
                
                promptContent = await generateResponse(
                  `Generate a detailed image generation prompt for a scene from this voiceover script. The prompt should be descriptive and suitable for AI image generation.`,
                  {
                    mode: 'picture_prompt',
                    storyTitle: storyOutline.storyTitle,
                    headingName: script.headingName,
                    headingDescription: script.headingDescription,
                    scriptContent: script.scriptContent,
                    promptNumber: promptNum,
                  }
                );
                
                console.log(`Raw Gemini response type:`, typeof promptContent);
                console.log(`Raw Gemini response length:`, promptContent ? promptContent.length : 'NULL');
                console.log(`Raw Gemini response preview:`, promptContent ? promptContent.substring(0, 200) : 'NULL');
                
                console.log(`Gemini response for prompt ${promptNum}:`, promptContent ? promptContent.substring(0, 100) + '...' : 'NULL/EMPTY');
                
                // Validate the response
                if (promptContent && promptContent.trim().length > 0) {
                  console.log(`Successfully generated prompt ${promptNum} for heading ${script.headingNumber}`);
                  break; // Success, exit retry loop
                }
                
                retryCount++;
                if (retryCount < maxRetries) {
                  console.log(`Retry ${retryCount} for prompt ${promptNum} of heading ${script.headingNumber}`);
                  await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // Exponential backoff
                }
              } catch (retryError) {
                retryCount++;
                console.error(`Retry ${retryCount} failed for prompt ${promptNum} of heading ${script.headingNumber}:`, retryError);
                console.error(`Error details:`, {
                  message: retryError instanceof Error ? retryError.message : 'Unknown error',
                  stack: retryError instanceof Error ? retryError.stack : undefined,
                  name: retryError instanceof Error ? retryError.name : 'Unknown'
                });
                
                if (retryCount < maxRetries) {
                  await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
                }
              }
            }
            
            // If still no prompt after retries, generate a fallback prompt
            if (!promptContent || promptContent.trim().length === 0) {
              console.warn(`Generating fallback prompt for heading ${script.headingNumber}, prompt ${promptNum}`);
              promptContent = generateFallbackPrompt(script.headingName, script.scriptContent, promptNum);
            }
            
            // Final validation - ensure we have a prompt
            if (!promptContent || promptContent.trim().length === 0) {
              console.error(`Failed to generate prompt for heading ${script.headingNumber}, prompt ${promptNum} - using emergency fallback`);
              promptContent = `Cinematic Wild West scene: ${script.headingName}. Dramatic lighting, authentic period details, cinematic composition.`;
            }

            // Create prompt object with appropriate name based on prompt number
            let promptName = '';
            switch (promptNum) {
              case 1:
                promptName = 'Wide Shot';
                break;
              case 2:
                promptName = 'Medium Shot';
                break;
              case 3:
                promptName = 'Close-up Shot';
                break;
            }

            imagePrompts.push({
              promptName,
              promptText: promptContent.trim(),
              promptNumber: promptNum,
              imageUrl: null, // Will be filled later when images are generated
            });

            totalPromptsGenerated++;
            console.log(`Generated prompt ${promptNum} for heading ${script.headingNumber}: ${script.headingName}`);
          } catch (geminiError) {
            console.error(`Error generating prompt ${promptNum} for heading ${script.headingNumber}:`, geminiError);
            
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
            
            // Instead of throwing an error, generate a fallback prompt
            console.warn(`Using fallback prompt for heading ${script.headingNumber}, prompt ${promptNum} due to Gemini API error`);
            promptContent = generateFallbackPrompt(script.headingName, script.scriptContent, promptNum);
          }

          // Add delay between prompts to avoid rate limiting
          if (promptNum < 3) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }

        // Update the StoryScript with the generated image prompts
        console.log(`Updating StoryScript ${script._id} with ${imagePrompts.length} image prompts:`, imagePrompts);
        
        const updateResult = await StoryScript.findByIdAndUpdate(script._id, {
          imagePrompts: imagePrompts,
        }, { new: true });
        
        if (updateResult) {
          console.log(`✅ Successfully updated StoryScript ${script._id} with image prompts`);
        } else {
          console.error(`❌ Failed to update StoryScript ${script._id}`);
        }

        // Add delay between headings to avoid rate limiting
        if (script !== storyScripts[storyScripts.length - 1]) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      // Update story outline status
      await StoryOutline.findByIdAndUpdate(storyOutlineId, {
        status: 'completed',
      });

      console.log(`Successfully generated ${totalPromptsGenerated} picture prompts for ${storyScripts.length} headings`);
      
      return NextResponse.json({
        success: true,
        data: {
          message: `Successfully generated ${totalPromptsGenerated} picture prompts for ${storyScripts.length} headings`,
          totalPrompts: totalPromptsGenerated,
          totalHeadings: storyScripts.length,
        },
      });

    } catch (geminiError) {
      console.error('Gemini API error:', geminiError);
      throw geminiError;
    }
  } catch (error) {
    console.error('Generate picture prompts error:', error);
    
    // Provide more specific error messages
    let errorMessage = 'Internal server error';
    if (error instanceof Error) {
      if (error.message.includes('rate limit') || error.message.includes('quota')) {
        errorMessage = 'API rate limit reached. Please wait a few minutes and try again.';
      } else if (error.message.includes('Gemini API')) {
        errorMessage = 'AI service temporarily unavailable. Please try again later.';
      } else {
        errorMessage = error.message;
      }
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}