import { GoogleGenAI } from "@google/genai";

// The client gets the API key from the environment variable `GEMINI_API_KEY`.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// System prompt for generating story outlines with EXACTLY 24 numbered headings
export const SYSTEM_PROMPT_OUTLINE = `Create a story outline with EXACTLY 24 numbered headings.

Title: [INSERT_YOUR_TITLE_HERE]

REQUIREMENTS:
- Create EXACTLY 24 numbered headings
- Every heading MUST start with a number and period (1., 2., 3., 4., 5., 6., 7., 8., 9., 10., 11., 12., 13., 14., 15., 16., 17., 18., 19., 20., 21., 22., 23., 24.)
- Each heading must end with [Word Count: XXX] where XXX is between 600-800
- Use Wild West themes: saloons, gunfights, dusty towns, cowboys, etc.
- Include ALL required elements for each heading:
  * Key Events/Focus
  * Emotions/Themes
  * Arc/Shift
  * Engagement Point
  * Viewer Prompt
  * Mini-Cliffhanger
  * Dialogue/Narration Balance
  * Slang/Dialect Level
  * Retention Trick (every 2-3 sections)
  * CTA Placements (every 2-3 sections)

FORMAT:
1. Starting HOOK: [Your Hook Title] [Word Count: 800]

Key Events/Focus: [Your content here]
Emotions/Themes: [Your content here]
Arc/Shift: [Your content here]
Engagement Point: [Your content here]
Viewer Prompt: [Your content here]
Mini-Cliffhanger: [Your content here]
Dialogue/Narration Balance: [Your content here]
Slang/Dialect Level: [Your content here]
Retention Trick: [Your content here]
CTA Placements:
A: "[Your CTA here]"
B: "[Your CTA here]"

2. [Your Second Heading] [Word Count: 700]
[Continue with all the same elements for heading 2]

3. [Your Third Heading] [Word Count: 750]
[Continue with all the same elements for heading 3]

...continue until heading 24.

Write only the story outline. No extra text or explanations.`;

// System prompt for generating individual voiceover scripts for each heading
export const SYSTEM_PROMPT_SCRIPT = `Write a voiceover script for this heading.

STORY TITLE: [STORY_TITLE]
HEADING: [HEADING_NAME]
DESCRIPTION: [HEADING_DESCRIPTION]
REQUIRED WORD COUNT: [WORD_COUNT] words (MUST be exact)

INSTRUCTIONS:

1. Write a rich, detailed script for just this heading, strictly matching its word count.
2. At the end, include: "Write the next chapter: [Next Heading Name]"
3. Use clear, advanced conversational English (US 8th–10th grade reading level)
4. Include vivid vocabulary and immersive phrasing
5. Add emotionally compelling dialogue with Wild West authenticity
6. Include sensory/environment details (rain, creaking floorboards, scent of hay, etc.)
7. Maintain 60–70% narration, 30–40% dialogue
8. At the end, ask a unique, story-driven question
9. Add a mini-cliffhanger line
10. The script MUST be exactly [WORD_COUNT] words

Write only the voiceover script. No extra text or explanations.`;

// System prompt for generating picture prompts for image generation
export const SYSTEM_PROMPT_PICTURE = `Create a detailed image generation prompt for a Wild West scene.

STORY TITLE: [STORY_TITLE]
HEADING: [HEADING_NAME]
HEADING DESCRIPTION: [HEADING_DESCRIPTION]
PROMPT NUMBER: [PROMPT_NUMBER] of 3

INSTRUCTIONS:

1. **Scene Focus**: Create a prompt for a specific scene or moment from the voiceover script content.

2. **Visual Style**: 
   - Cinematic Wild West aesthetic
   - High contrast lighting
   - Dramatic composition
   - 4K quality, detailed textures
   - Professional photography style

3. **Prompt Structure**:
   - Start with the main subject/action
   - Include setting and environment details
   - Specify lighting and atmosphere
   - Add cinematic elements (depth of field, composition)
   - Include quality specifications

4. **For Prompt [PROMPT_NUMBER]**:
   - Prompt 1: Wide/establishing shot of the main scene
   - Prompt 2: Medium shot focusing on characters/action
   - Prompt 3: Close-up or detail shot with emotional focus

5. **Language**: Use clear, descriptive language suitable for AI image generation. Avoid abstract concepts.

6. **Length**: Keep the prompt concise but detailed (2-3 sentences maximum).

Example format:
"[Main subject/action], [setting details], [lighting/atmosphere], [cinematic elements], [quality specs]"

Write only the image generation prompt. No extra text or explanations.`;

export interface GenerateResponseOptions {
  storyTitle?: string;
  overridePrompt?: string;
  mode?: "outline" | "script" | "picture_prompt";
  scriptHeadingName?: string;
  scriptHeadingDescription?: string;
  scriptTargetWords?: number;
  nextHeadingName?: string;
  headingName?: string;
  headingDescription?: string;
  scriptContent?: string;
  promptNumber?: number;
}

export async function generateResponse(
  question: string,
  options: GenerateResponseOptions = {}
): Promise<string> {
  try {
    console.log('generateResponse called with:', { question: question.substring(0, 100), options });
    
    const title = options.storyTitle && options.storyTitle.trim().length > 0
      ? options.storyTitle.trim()
      : question.length > 0
      ? question.slice(0, 80)
      : "Untitled";

    const mode = options.mode ?? "outline";
    console.log('Using mode:', mode);

    if (mode === "script") {
      // Script generation mode
      const headingName = options.scriptHeadingName ?? "[HEADING NAME MISSING]";
      const headingDesc = options.scriptHeadingDescription ?? "[HEADING DESCRIPTION MISSING]";
      const words = options.scriptTargetWords ?? 700;
      const nextHeading = options.nextHeadingName ?? "Next Chapter";

      const scriptPrompt = SYSTEM_PROMPT_SCRIPT
        .replace("[STORY_TITLE]", title)
        .replace("[HEADING_NAME]", headingName)
        .replace("[HEADING_DESCRIPTION]", headingDesc)
        .replace(/\[WORD_COUNT\]/g, words.toString())
        .replace("[Next Heading Name]", nextHeading);

      const input = `${scriptPrompt}

USER PROMPT: ${question}

Write only the voiceover script. No extra text or explanations.`;

      const resp = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: input,
      });

      return resp.text ?? "";
         } else if (mode === "picture_prompt") {
       console.log('Picture prompt mode activated');
       // Picture prompt generation mode
       const headingName = options.headingName ?? "[HEADING NAME MISSING]";
       const headingDesc = options.headingDescription ?? "[HEADING DESCRIPTION MISSING]";
       const promptNum = options.promptNumber ?? 1;
       
       console.log('Picture prompt parameters:', { headingName, headingDesc, promptNum, storyTitle: title });

      const picturePrompt = SYSTEM_PROMPT_PICTURE
        .replace("[STORY_TITLE]", title)
        .replace("[HEADING_NAME]", headingName)
        .replace("[HEADING_DESCRIPTION]", headingDesc)
        .replace("[PROMPT_NUMBER]", promptNum.toString());

             const input = `${picturePrompt}

VOICEOVER SCRIPT CONTENT: ${options.scriptContent || "No script content provided"}

USER PROMPT: ${question}

Write only the image generation prompt. No extra text or explanations.`;

       console.log('Calling Gemini API with input length:', input.length);
       console.log('Input preview:', input.substring(0, 200) + '...');
       
       const resp = await Promise.race([
         ai.models.generateContent({
           model: "gemini-2.5-flash",
           contents: input,
         }),
         new Promise<never>((_, reject) => 
           setTimeout(() => reject(new Error('Gemini API timeout after 30 seconds')), 30000)
         )
       ]);

       console.log('Gemini API response received:', resp);
       console.log('Response text type:', typeof resp.text);
       console.log('Response text length:', resp.text ? resp.text.length : 'NULL');
       
       return resp.text ?? "";
    } else {
      // Outline generation mode
      const outlinePrompt = SYSTEM_PROMPT_OUTLINE.replace("[INSERT_YOUR_TITLE_HERE]", title);
      const input = `${outlinePrompt}

USER PROMPT: ${question}

Write only the story outline with exactly 24 numbered headings. No extra text or explanations.`;

      const resp = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: input,
      });

      return resp.text ?? "";
    }
  } catch (error) {
    console.error("Error generating response:", error);
    throw new Error("Failed to generate response from Gemini API");
  }
}

// Generate only the outline
export async function generateOutline(
  storyTitle: string,
  userPrompt: string
): Promise<string> {
  return generateResponse(userPrompt, { mode: "outline", storyTitle });
}

// Generate the script for a specific heading
export async function generateScriptForHeading(
  storyTitle: string,
  headingName: string,
  headingDescription: string,
  targetWordCount: number,
  nextHeadingName: string,
  userPrompt: string = ""
): Promise<string> {
  return generateResponse(userPrompt, {
    mode: "script",
    storyTitle,
    scriptHeadingName: headingName,
    scriptHeadingDescription: headingDescription,
    scriptTargetWords: targetWordCount,
    nextHeadingName
  });
}
