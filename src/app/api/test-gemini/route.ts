import { NextRequest, NextResponse } from 'next/server';
import { generateResponse } from '@/lib/gemini';

export async function GET(request: NextRequest) {
  try {
    console.log('Testing Gemini API...');
    
    // Check environment variables
    const apiKey = process.env.GEMINI_API_KEY;
    console.log('GEMINI_API_KEY exists:', !!apiKey);
    console.log('GEMINI_API_KEY length:', apiKey ? apiKey.length : 0);
    console.log('GEMINI_API_KEY preview:', apiKey ? apiKey.substring(0, 10) + '...' : 'NOT SET');
    
    if (!apiKey) {
      return NextResponse.json({
        success: false,
        error: 'GEMINI_API_KEY environment variable is not set'
      }, { status: 500 });
    }
    
    // Test with a simple prompt
    const testResponse = await generateResponse(
      'Generate a simple test response',
      { mode: 'picture_prompt', storyTitle: 'Test Story', headingName: 'Test Heading', promptNumber: 1 }
    );
    
    console.log('Test response:', testResponse);
    console.log('Response type:', typeof testResponse);
    console.log('Response length:', testResponse ? testResponse.length : 'NULL');
    
    return NextResponse.json({
      success: true,
      response: testResponse,
      responseType: typeof testResponse,
      responseLength: testResponse ? testResponse.length : 'NULL'
    });
    
  } catch (error) {
    console.error('Gemini test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}
