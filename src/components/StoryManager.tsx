'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface StoryOutline {
  _id: string;
  storyTitle: string;
  outline: string;
  totalHeadings: number;
  completedHeadings: number;
  status: string;
}

interface StoryScript {
  _id: string;
  headingName: string;
  scriptContent: string;
  wordCount: number;
  targetWordCount: number;
  headingNumber: number;
  status: string;
}

interface StoryManagerProps {
  conversationId: string;
  onStoryGenerated: (storyOutline: StoryOutline) => void;
}

export default function StoryManager({ conversationId, onStoryGenerated }: StoryManagerProps) {
  const [storyTitle, setStoryTitle] = useState('');
  const [userPrompt, setUserPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStoryOutline, setCurrentStoryOutline] = useState<StoryOutline | null>(null);
  const [generatedScripts, setGeneratedScripts] = useState<StoryScript[]>([]);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [selectedHeading, setSelectedHeading] = useState<string>('');
  const { token } = useAuth();

  // Extract headings from outline with detailed parsing
  const extractHeadings = (outline: string) => {
    // Updated regex to match the actual format: "1. Heading Name [Word Count: XXX]"
    const headingRegex = /(\d+)\.\s+([^[]+)\[Word Count:\s*(\d+)\]/g;
    const headings: Array<{ 
      number: number; 
      name: string; 
      wordCount: number; 
      description: string;
      emotions?: string;
      characterArc?: string;
      engagementPoint?: string;
      viewerPrompt?: string;
      miniCliffhanger?: string;
    }> = [];
    
    let match;
    while ((match = headingRegex.exec(outline)) !== null) {
      const headingNumber = parseInt(match[1]);
      const headingName = match[2].trim();
      const wordCount = parseInt(match[3]);
      
      // Extract additional details from the outline content
      const startIndex = match.index + match[0].length;
      const nextHeadingIndex = outline.indexOf(`${headingNumber + 1}.`, startIndex);
      const contentEnd = nextHeadingIndex > -1 ? nextHeadingIndex : outline.length;
      const headingContent = outline.substring(startIndex, contentEnd);
      
      // Try to extract additional details using regex patterns
      const emotionsMatch = headingContent.match(/Emotions\/Themes:\s*([^.\n]+)/i);
      const characterArcMatch = headingContent.match(/Character Arc:\s*([^.\n]+)/i);
      const engagementMatch = headingContent.match(/Engagement Point:\s*([^.\n]+)/i);
      const viewerPromptMatch = headingContent.match(/Viewer Prompt:\s*([^.\n]+)/i);
      const cliffhangerMatch = headingContent.match(/Mini-Cliffhanger:\s*([^.\n]+)/i);
      
      headings.push({
        number: headingNumber,
        name: headingName,
        wordCount: wordCount,
        description: headingName, // Use heading name as description for now
        emotions: emotionsMatch ? emotionsMatch[1].trim() : undefined,
        characterArc: characterArcMatch ? characterArcMatch[1].trim() : undefined,
        engagementPoint: engagementMatch ? engagementMatch[1].trim() : undefined,
        viewerPrompt: viewerPromptMatch ? viewerPromptMatch[1].trim() : undefined,
        miniCliffhanger: cliffhangerMatch ? cliffhangerMatch[1].trim() : undefined,
      });
    }
    
    // If no headings found with the regex, try alternative formats
    if (headings.length === 0) {
      // Try to find numbered headings without word count
      const simpleHeadingRegex = /(\d+)\.\s+([^\n]+)/g;
      let simpleMatch;
      let headingNumber = 1;
      while ((simpleMatch = simpleHeadingRegex.exec(outline)) !== null) {
        headings.push({
          number: headingNumber,
          name: simpleMatch[2].trim(),
          wordCount: 700, // Default word count
          description: simpleMatch[2].trim(),
        });
        headingNumber++;
      }
    }
    
    console.log('Extracted headings:', headings); // Debug log
    return headings;
  };

  const generateStoryOutline = async () => {
    if (!storyTitle.trim() || !userPrompt.trim() || !token) return;

    setIsGenerating(true);
    try {
      console.log('Starting story outline generation...');
      console.log('Story Title:', storyTitle);
      console.log('User Prompt:', userPrompt);
      console.log('Conversation ID:', conversationId);
      
      // First, create a story outline using the dedicated API
      const response = await fetch('/api/story/generate-outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyTitle: storyTitle.trim(),
          userPrompt,
          conversationId,
        }),
      });

      const data = await response.json();
      console.log('API Response:', data);
      
      if (data.success) {
        // Use the actual story outline data from the API
        const storyOutline: StoryOutline = {
          _id: data.data._id,
          storyTitle: data.data.storyTitle,
          outline: data.data.outline,
          totalHeadings: data.data.totalHeadings,
          completedHeadings: data.data.completedHeadings,
          status: data.data.status,
        };
        
        console.log('Created StoryOutline object:', storyOutline);
        console.log('Outline content length:', storyOutline.outline.length);
        console.log('Extracted headings count:', extractHeadings(storyOutline.outline).length);
        
        setCurrentStoryOutline(storyOutline);
        onStoryGenerated(storyOutline);
        
        console.log('Story outline state updated successfully');
      } else {
        console.error('API returned error:', data.error);
      }
    } catch (error) {
      console.error('Error generating story outline:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateScriptForHeading = async (heading: { number: number; name: string; wordCount: number; description: string }) => {
    if (!currentStoryOutline || !token) return;

    setIsGeneratingScript(true);
    try {
      const response = await fetch('/api/story/generate-script', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyOutlineId: currentStoryOutline._id,
          headingName: heading.name,
          headingDescription: heading.description,
          targetWordCount: heading.wordCount,
          headingNumber: heading.number,
          conversationId,
        }),
      });

      const data = await response.json();
      if (data.success) {
        const newScript: StoryScript = {
          _id: data.data._id,
          headingName: data.data.headingName,
          scriptContent: data.data.scriptContent,
          wordCount: data.data.wordCount,
          targetWordCount: data.data.targetWordCount,
          headingNumber: data.data.headingNumber,
          status: data.data.status,
        };
        
        setGeneratedScripts(prev => [...prev, newScript]);
      }
    } catch (error) {
      console.error('Error generating script:', error);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  if (!conversationId) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-yellow-800">Start a conversation to generate a story.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Story Generation Form */}
      {!currentStoryOutline && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Generate Wild West Story</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Story Title
              </label>
                             <input
                 type="text"
                 value={storyTitle}
                 onChange={(e) => setStoryTitle(e.target.value)}
                 placeholder="Enter your story title..."
                 className="w-full border border-gray-300 text-gray-900 bg-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
               />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Story Prompt
              </label>
                             <textarea
                 value={userPrompt}
                 onChange={(e) => setUserPrompt(e.target.value)}
                 placeholder="Describe your story idea, characters, or setting..."
                 rows={4}
                 className="w-full border border-gray-300 text-gray-900 bg-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
               />
            </div>
            
            <button
              onClick={generateStoryOutline}
              disabled={isGenerating || !storyTitle.trim() || !userPrompt.trim()}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? 'Generating Story Outline...' : 'Generate Story Outline'}
            </button>
          </div>
        </div>
      )}

      {/* Story Outline Display */}
      {currentStoryOutline && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-xl font-semibold text-gray-800">
              {currentStoryOutline.storyTitle}
            </h3>
            <p className="text-sm text-gray-800 mt-1">
              Status: {currentStoryOutline.status} | 
              Headings: {currentStoryOutline.completedHeadings}/{currentStoryOutline.totalHeadings}
            </p>
          </div>
          
          <div className="p-6">
            {/* Structured Outline Display */}
            <div className="space-y-6">
              {extractHeadings(currentStoryOutline.outline).map((heading) => (
                <div key={heading.number} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-start justify-between mb-4">
                    <h4 className="text-lg font-semibold text-gray-900">
                      {heading.number}. {heading.name}
                    </h4>
                    <span className="text-sm font-medium text-blue-600 bg-blue-100 px-3 py-1 rounded">
                      {heading.wordCount} words
                    </span>
                  </div>
                  
                  {/* Heading Details Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Left Column */}
                    <div className="space-y-3">
                      <div>
                        <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                          <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                          Key Events & Focus
                        </h5>
                        <p className="text-gray-800 bg-white p-3 rounded border text-sm">
                          {heading.description}
                        </p>
                      </div>
                      
                      {heading.emotions && (
                        <div>
                          <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                            <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                            Emotions & Themes
                          </h5>
                          <p className="text-gray-800 bg-white p-3 rounded border text-sm">
                            {heading.emotions}
                          </p>
                        </div>
                      )}
                      
                      {heading.characterArc && (
                        <div>
                          <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                            <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                            Character Arc
                          </h5>
                          <p className="text-gray-800 bg-white p-3 rounded border text-sm">
                            {heading.characterArc}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {/* Right Column */}
                    <div className="space-y-3">
                      {heading.engagementPoint && (
                        <div>
                          <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                            <span className="w-2 h-2 bg-orange-500 rounded-full mr-2"></span>
                            Engagement Point
                          </h5>
                          <p className="text-gray-800 bg-white p-3 rounded border text-sm">
                            {heading.engagementPoint}
                          </p>
                        </div>
                      )}
                      
                      {heading.viewerPrompt && (
                        <div>
                          <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                            <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                            Viewer Prompt
                          </h5>
                          <p className="text-gray-800 bg-white p-3 rounded border text-sm italic">
                            "{heading.viewerPrompt}"
                          </p>
                        </div>
                      )}
                      
                      {heading.miniCliffhanger && (
                        <div>
                          <h5 className="font-medium text-gray-800 mb-2 flex items-center">
                            <span className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></span>
                            Mini-Cliffhanger
                          </h5>
                          <p className="text-gray-800 bg-white p-3 rounded border text-sm">
                            {heading.miniCliffhanger}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Word Count Display */}
                  <div className="mt-4 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                                              <span className="text-sm text-gray-800">Target Word Count:</span>
                      <span className="text-sm font-semibold text-blue-600">{heading.wordCount} words</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Debug info */}
            <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded">
              <p className="text-sm text-blue-800">
                <strong>Debug Info:</strong> Outline length: {currentStoryOutline.outline.length} characters
              </p>
              <p className="text-sm text-blue-800">
                <strong>Extracted Headings:</strong> {extractHeadings(currentStoryOutline.outline).length} found
              </p>
              <p className="text-sm text-blue-800">
                <strong>Outline Preview:</strong> {currentStoryOutline.outline.substring(0, 200)}...
              </p>
              <p className="text-sm text-blue-800">
                <strong>Current Story Outline State:</strong> {JSON.stringify(currentStoryOutline, null, 2)}
              </p>
            </div>
            
            {/* Generate Voiceover Script Button - Step 2 */}
            <div className="mt-6 text-center">
              <button
                onClick={() => setSelectedHeading('all')}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 text-lg font-medium"
              >
                🎭 Generate Voiceover Script
              </button>
              <p className="text-sm text-gray-800 mt-2">
                Click to generate the full voiceover script for your story
              </p>
            </div>
            
            {/* Additional Debug - Show if button should be visible */}
            <div className="mt-4 p-2 bg-yellow-50 border border-yellow-200 rounded text-center">
              <p className="text-xs text-yellow-800">
                <strong>Button Visibility Check:</strong> currentStoryOutline exists: {currentStoryOutline ? 'YES' : 'NO'} | 
                Outline content: {currentStoryOutline.outline ? 'EXISTS' : 'MISSING'} | 
                Headings found: {extractHeadings(currentStoryOutline.outline).length}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Script Generation Section - Step 3 */}
      {currentStoryOutline && selectedHeading === 'all' && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-xl font-semibold text-gray-800">Generate Voiceover Scripts</h3>
            <p className="text-sm text-gray-800 mt-1">
              Generate individual scripts for each heading in your story
            </p>
          </div>
          
          <div className="p-6">
            <div className="space-y-3">
              {extractHeadings(currentStoryOutline.outline).map((heading) => {
                const isGenerated = generatedScripts.some(script => script.headingNumber === heading.number);
                
                return (
                  <div key={heading.number} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900">
                        {heading.number}. {heading.name}
                      </h5>
                      <p className="text-sm text-gray-800">
                        Target: {heading.wordCount} words
                      </p>
                    </div>
                    
                    <button
                      onClick={() => generateScriptForHeading(heading)}
                      disabled={isGenerated || isGeneratingScript}
                      className={`px-4 py-2 rounded-lg text-sm font-medium ${
                        isGenerated
                          ? 'bg-green-100 text-green-800 cursor-not-allowed'
                          : isGeneratingScript
                          ? 'bg-gray-100 text-gray-600 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isGenerated ? '✅ Script Generated' : isGeneratingScript ? 'Generating...' : 'Generate Script'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Generated Scripts Display */}
      {generatedScripts.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-xl font-semibold text-gray-800">Generated Voiceover Scripts</h3>
            <p className="text-sm text-gray-800 mt-1">
              {generatedScripts.length} scripts generated
            </p>
          </div>
          
          <div className="p-6 space-y-6">
            {generatedScripts.map((script) => (
              <div key={script._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-lg font-medium text-gray-900">
                    {script.headingNumber}. {script.headingName}
                  </h4>
                  <span className="text-sm text-gray-800">
                    {script.wordCount}/{script.targetWordCount} words
                  </span>
                </div>
                
                <div className="prose max-w-none">
                  <pre className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 p-4 rounded-lg">
                    {script.scriptContent}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
