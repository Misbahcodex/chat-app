"use client";

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { ImagePrompt, StoryScriptWithPrompts } from "@/types";

// Interfaces
interface StoryOutline {
  _id: string;
  storyTitle: string;
  outline: string;
  totalHeadings: number;
  completedHeadings: number;
  status: string;
  createdAt: string;
}

interface StoryScript {
  _id: string;
  parentId: string; // Points to StoryOutline
  headingName: string;
  headingDescription: string;
  scriptContent: string;
  wordCount: number;
  targetWordCount: number;
  headingNumber: number;
  status: string;
  imagePrompts?: {
    promptName: string;
    promptText: string;
    promptNumber: number;
    imageUrl: string | null;
  }[];
}

interface Heading {
  number: number;
  name: string;
  wordCount: number;
  description: string;
}

export default function ChatComponent() {
  const { token, user, logout } = useAuth();
  const [storyTitle, setStoryTitle] = useState('');
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [currentStoryOutline, setCurrentStoryOutline] = useState<StoryOutline | null>(null);
  const [generatedScripts, setGeneratedScripts] = useState<StoryScript[]>([]);
  const [storyOutlines, setStoryOutlines] = useState<StoryOutline[]>([]);
  const [currentStoryOutlineId, setCurrentStoryOutlineId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [extractedHeadings, setExtractedHeadings] = useState<Heading[]>([]);
  const [picturePrompts, setPicturePrompts] = useState<any[]>([]);
  const [isGeneratingPrompts, setIsGeneratingPrompts] = useState(false);
  const [showPicturePrompts, setShowPicturePrompts] = useState(false);
  
  // New state for regenerate functionality
  const [isRegeneratingOutline, setIsRegeneratingOutline] = useState(false);
  const [isRegeneratingScripts, setIsRegeneratingScripts] = useState(false);
  const [selectedHeadingsForRegeneration, setSelectedHeadingsForRegeneration] = useState<Set<number>>(new Set());
  const [regenerationInput, setRegenerationInput] = useState('');
  
  // New state for double-click editing
  const [editingField, setEditingField] = useState<{key: string, type: 'outline' | 'script' | 'heading' | 'prompt'} | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch story outlines on component mount
  useEffect(() => {
    if (token) {
      fetchStoryOutlines();
    }
  }, [token]);

  // Scroll to bottom when scripts are added
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [generatedScripts]);

  const fetchStoryOutlines = async () => {
    try {
      const response = await fetch('/api/story/outlines', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setStoryOutlines(data.data);
      }
    } catch (error) {
      console.error('Error fetching story outlines:', error);
    }
  };

  const loadStoryData = async (storyOutlineId: string) => {
    try {
      console.log('🔄 Loading story data for:', storyOutlineId);
      
      // Load existing scripts for this story outline
      const scriptsResponse = await fetch(`/api/story/scripts/${storyOutlineId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (scriptsResponse.ok) {
        const scriptsData = await scriptsResponse.json();
        if (scriptsData.success) {
          console.log('📝 Loaded scripts:', scriptsData.data.length);
          console.log('📝 Scripts with imagePrompts:', scriptsData.data.filter((s: any) => s.imagePrompts && s.imagePrompts.length > 0).length);
          setGeneratedScripts(scriptsData.data);
          

          
          // If we have scripts but no extracted headings, extract them from the current story outline
          if (scriptsData.data.length > 0 && extractedHeadings.length === 0 && currentStoryOutline) {
            console.log('🔍 Extracting headings from current story outline for existing scripts');
            const headings = extractHeadings(currentStoryOutline.outline);
            setExtractedHeadings(headings);
            console.log('🔍 Set extracted headings:', headings.length);
            

          }
          
          // Check if any scripts have image prompts
          const scriptsWithPrompts = scriptsData.data.filter((s: any) => s.imagePrompts && s.imagePrompts.length > 0);
          if (scriptsWithPrompts.length > 0) {
            console.log('🎨 Found scripts with image prompts, updating UI state');
            setShowPicturePrompts(true);
            
            // Convert to the format expected by the UI
            const promptsByHeading = scriptsWithPrompts.map((script: any) => ({
              headingNumber: script.headingNumber,
              headingName: script.headingName,
              prompts: script.imagePrompts!.map((prompt: any) => ({
                promptName: prompt.promptName,
                promptText: prompt.promptText,
                promptNumber: prompt.promptNumber,
                imageUrl: prompt.imageUrl,
              })).sort((a: any, b: any) => a.promptNumber - b.promptNumber)
            }));
            
            setPicturePrompts(promptsByHeading);
          }
        }
      }

      // Also load picture prompts if they exist (for backward compatibility)
      await loadPicturePrompts(storyOutlineId);
    } catch (error) {
      console.error('Error loading story data:', error);
    }
  };

  const loadPicturePrompts = async (storyOutlineId: string) => {
    try {
      console.log('🔍 Loading picture prompts for story outline:', storyOutlineId);
      console.log('🔍 Current generatedScripts state:', generatedScripts);
      
      // Check if any existing scripts already have image prompts
      const scriptsWithPrompts = generatedScripts.filter(script => 
        script.imagePrompts && script.imagePrompts.length > 0
      );
      
      console.log('🔍 Scripts with prompts found:', scriptsWithPrompts.length);
      
      if (scriptsWithPrompts.length > 0) {
        // Convert to the format expected by the UI
        const promptsByHeading = scriptsWithPrompts.map(script => ({
          headingNumber: script.headingNumber,
          headingName: script.headingName,
          prompts: script.imagePrompts!.map((prompt: any) => ({
            promptName: prompt.promptName,
            promptText: prompt.promptText,
            promptNumber: prompt.promptNumber,
            imageUrl: prompt.imageUrl,
          })).sort((a: any, b: any) => a.promptNumber - b.promptNumber)
        }));
        
        console.log('🔍 Setting picture prompts in UI:', promptsByHeading);
                    setPicturePrompts(promptsByHeading);
            setShowPicturePrompts(true);
            
            

            
            console.log(`✅ Picture prompts already exist: ${scriptsWithPrompts.length} headings have prompts`);
            return;
      }

      // If no existing prompts, try to fetch from API (for backward compatibility)
      const response = await fetch(`/api/story/picture-prompts?storyOutlineId=${storyOutlineId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPicturePrompts(data.data.promptsByHeading);
          setShowPicturePrompts(data.data.totalPrompts > 0);
          
          // If prompts already exist, show a message
          if (data.data.totalPrompts > 0) {
            console.log(`Picture prompts already exist: ${data.data.totalPrompts} prompts for ${data.data.totalHeadings} headings`);
          }
        }
      }
    } catch (error) {
      console.error('Error loading picture prompts:', error);
    }
  };

  const generatePicturePrompts = async () => {
    if (!currentStoryOutline || !token) {
      alert('No story outline selected or authentication token missing.');
      return;
    }

    setIsGeneratingPrompts(true);
    try {
      const response = await fetch('/api/story/generate-picture-prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyOutlineId: currentStoryOutline._id,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Show success message
        const successMessage = `Successfully generated ${data.data.totalPrompts} picture prompts for ${data.data.totalHeadings} headings!`;
        alert(successMessage);
        
        // Reload the story data to get updated scripts with image prompts
        await loadStoryData(currentStoryOutline._id);
        
        // Also reload picture prompts specifically
        await loadPicturePrompts(currentStoryOutline._id);
      } else {
        // Check if it's because prompts already exist
        if (data.error && data.error.includes('already generated')) {
          alert('Picture prompts already exist for this story outline. Loading existing prompts...');
          await loadPicturePrompts(currentStoryOutline._id);
        } else {
          // Provide more helpful error messages
          let errorMessage = data.error || 'Unknown error';
          if (errorMessage.includes('rate limit')) {
            errorMessage = 'API rate limit reached. Please wait a few minutes and try again.';
          } else if (errorMessage.includes('timeout')) {
            errorMessage = 'Request timed out. Please try again.';
          } else if (errorMessage.includes('AI service')) {
            errorMessage = 'AI service temporarily unavailable. Please try again later.';
          }
          alert('Error generating picture prompts: ' + errorMessage);
        }
      }
    } catch (error) {
      console.error('Error generating picture prompts:', error);
      alert('Error generating picture prompts: ' + error);
    } finally {
      setIsGeneratingPrompts(false);
    }
  };

  const generateStoryOutline = async () => {
    if (!storyTitle.trim() || !token) return;

    setIsGeneratingOutline(true);
    try {
      const response = await fetch('/api/story/generate-outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyTitle: storyTitle.trim(),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        console.log('Story outline response:', data);
        console.log('Outline content:', data.data.outline);
        console.log('Total headings:', data.data.totalHeadings);
        
        const storyOutline: StoryOutline = {
          _id: data.data._id,
          storyTitle: data.data.storyTitle,
          outline: data.data.outline,
          totalHeadings: data.data.totalHeadings,
          completedHeadings: data.data.completedHeadings,
          status: data.data.status,
          createdAt: data.data.createdAt,
        };
        
        setCurrentStoryOutline(storyOutline);
        setCurrentStoryOutlineId(data.data._id);
        setStoryTitle('');
        setGeneratedScripts([]);
        setPicturePrompts([]);
        setShowPicturePrompts(false);
        setIsGeneratingPrompts(false);
        
        // Extract headings from the outline
        const headings = extractHeadings(data.data.outline);
        setExtractedHeadings(headings);
        
        fetchStoryOutlines();
      } else {
        alert('Error generating story outline: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error generating story outline:', error);
      alert('Error generating story outline: ' + error);
    } finally {
      setIsGeneratingOutline(false);
    }
  };

  const generateVoiceoverScript = async () => {
    if (!currentStoryOutline || !token) {
      alert('No story outline selected or authentication token missing. Please log in again.');
      return;
    }

    // Validate token before starting
    try {
      const tokenValidationResponse = await fetch('/api/story/outlines', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (!tokenValidationResponse.ok) {
        alert('Authentication failed. Please log in again.');
        logout();
        return;
      }
    } catch (error) {
      console.error('Token validation error:', error);
      alert('Authentication check failed. Please log in again.');
      logout();
      return;
    }

    setIsGeneratingScript(true);
    try {
      console.log('Starting voiceover script generation...');
      console.log('Current story outline:', currentStoryOutline);
      console.log('Using token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');
      
      const headings = extractHeadings(currentStoryOutline.outline);
      console.log('Extracted headings for script generation:', headings);
      
      if (headings.length === 0) {
        alert('No headings found in the story outline. Please regenerate the outline.');
        setIsGeneratingScript(false);
        return;
      }
      
      for (let i = 0; i < headings.length; i++) {
        const heading = headings[i];
        console.log(`Generating script for heading ${i + 1}/${headings.length}:`, heading);
        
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
            }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            console.error(`Script ${i + 1} failed with status ${response.status}:`, errorData);
            
            if (response.status === 401 || response.status === 400) {
              alert('Authentication failed. Please log in again.');
              logout();
              break;
            }
            
            if (errorData.error && (errorData.error.includes('rate limit') || errorData.error.includes('quota'))) {
              alert(`Rate limit reached while generating script ${i + 1}. Please wait and try again.`);
              break;
            }
            
            throw new Error(`HTTP ${response.status}: ${errorData.error || 'Unknown error'}`);
          }

          const data = await response.json();
          if (data.success) {
            console.log(`Script ${i + 1} generated successfully:`, data.data);
            
            const newScript: StoryScript = {
              _id: data.data._id,
              parentId: currentStoryOutline._id,
              headingName: data.data.headingName,
              headingDescription: data.data.headingDescription,
              scriptContent: data.data.scriptContent,
              wordCount: data.data.wordCount,
              targetWordCount: data.data.targetWordCount,
              headingNumber: data.data.headingNumber,
              status: data.data.status,
            };
            
            setGeneratedScripts(prev => [...prev, newScript]);
          } else {
            console.error(`Script ${i + 1} failed:`, data.error);
            if (data.error && (data.error.includes('rate limit') || data.error.includes('quota'))) {
              alert(`Rate limit reached while generating script ${i + 1}. Please wait and try again.`);
              break;
            }
          }
          
          if (i < headings.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (error) {
          console.error(`Error generating script ${i + 1}:`, error);
          if (error instanceof Error && error.message.includes('Authentication')) {
            alert('Authentication failed. Please log in again.');
            logout();
            break;
          }
          break;
        }
      }
    } finally {
      setIsGeneratingScript(false);
      // Reload picture prompts to check if any exist
      if (currentStoryOutline) {
        await loadPicturePrompts(currentStoryOutline._id);
      }
    }
  };

  // Function to format outline text for better display
  const formatOutlineText = (outline: string) => {
    // Add line breaks after headings that end with word count
    let formatted = outline.replace(/(\d+\.\s+[^[]+\[Word Count:\s*\d+\])(\d+\.\s+)/g, '$1\n\n$2');
    
    // Add line breaks after simple numbered headings
    formatted = formatted.replace(/(\d+\.\s+[^\n]+?)(\d+\.\s+)/g, '$1\n\n$2');
    
    // Ensure proper spacing around headings
    formatted = formatted.replace(/(\d+\.\s+[^\n]+)/g, '\n$1\n');
    
    return formatted.trim();
  };

  const extractHeadings = (outline: string): Heading[] => {
    console.log('=== EXTRACT HEADINGS DEBUG START ===');
    console.log('ExtractHeadings called with outline:', outline);
    console.log('Outline length:', outline.length);
    console.log('Outline first 500 chars:', outline.substring(0, 500));
    console.log('Outline last 500 chars:', outline.substring(Math.max(0, outline.length - 500)));

    const headings: Heading[] = [];
    
    // Look for numbered headings (1., 2., 3., etc.)
    const numberedHeadingPattern = /^(\d+)\.\s+([^[]+)\[Word Count:\s*(\d+)\]/gm;
    let match;
    
    while ((match = numberedHeadingPattern.exec(outline)) !== null) {
      const headingNumber = parseInt(match[1]);
      const headingName = match[2].trim();
      const wordCount = parseInt(match[3]);
      
      console.log(`✓ Found numbered heading ${headingNumber}: "${headingName}" with word count ${wordCount}`);
      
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
    
    console.log('=== EXTRACT HEADINGS DEBUG END ===');
    console.log('Final extracted headings count:', headings.length);
    console.log('Final extracted headings:', headings);
    return headings;
  };

  const handleNewStory = () => {
    setCurrentStoryOutlineId(null);
    setCurrentStoryOutline(null);
    setGeneratedScripts([]);
    setExtractedHeadings([]);
    setPicturePrompts([]);
    setShowPicturePrompts(false);
    setIsGeneratingPrompts(false);
  };

  const handleStorySelect = async (storyOutlineId: string) => {
    setCurrentStoryOutlineId(storyOutlineId);
    const selectedStory = storyOutlines.find(story => story._id === storyOutlineId);
    if (selectedStory) {
      setCurrentStoryOutline(selectedStory);
      
      // Reset picture prompts state
      setPicturePrompts([]);
      setShowPicturePrompts(false);
      setIsGeneratingPrompts(false);
      
      // Extract headings from the selected outline
      const headings = extractHeadings(selectedStory.outline);
      setExtractedHeadings(headings);
      
      await loadStoryData(storyOutlineId);
    }
  };

  // Regenerate outline function
  const regenerateOutline = async () => {
    if (!currentStoryOutline || !token) {
      alert('No story outline selected or authentication token missing.');
      return;
    }

    setIsRegeneratingOutline(true);
    try {
      const response = await fetch('/api/story/regenerate-outline', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyOutlineId: currentStoryOutline._id,
          storyTitle: currentStoryOutline.storyTitle,
          userPrompt: regenerationInput || 'Regenerate the story outline with the same theme and structure'
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Update the current story outline with new content
        const updatedOutline = { ...currentStoryOutline, outline: data.data.outline };
        setCurrentStoryOutline(updatedOutline);
        
        // Update story outlines list
        setStoryOutlines(prev => prev.map(outline => 
          outline._id === currentStoryOutline._id ? updatedOutline : outline
        ));
        
        // Extract new headings
        const newHeadings = extractHeadings(data.data.outline);
        setExtractedHeadings(newHeadings);
        
        // Clear existing scripts and picture prompts since outline changed
        setGeneratedScripts([]);
        setPicturePrompts([]);
        setShowPicturePrompts(false);
        
        alert('Story outline regenerated successfully!');
      } else {
        alert(`Failed to regenerate outline: ${data.error}`);
      }
    } catch (error) {
      console.error('Error regenerating outline:', error);
      alert('Failed to regenerate outline. Please try again.');
    } finally {
      setIsRegeneratingOutline(false);
      setRegenerationInput('');
    }
  };

  // Regenerate specific voiceover scripts function
  const regenerateScripts = async () => {
    if (!currentStoryOutline || !token || selectedHeadingsForRegeneration.size === 0) {
      alert('Please select headings to regenerate and provide changes description.');
      return;
    }

    setIsRegeneratingScripts(true);
    try {
      const selectedHeadings = Array.from(selectedHeadingsForRegeneration);
      
      for (const headingNumber of selectedHeadings) {
        const heading = extractedHeadings.find(h => h.number === headingNumber);
        if (!heading) continue;

        const existingScript = generatedScripts.find(s => s.headingNumber === headingNumber);
        if (!existingScript) continue;

        console.log(`Regenerating script for heading ${headingNumber}: ${heading.name}`);
        
        const response = await fetch('/api/story/regenerate-script', {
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
            userChanges: regenerationInput,
            existingScriptId: existingScript._id
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error(`Script regeneration failed for heading ${headingNumber}:`, errorData);
          continue;
        }

        const data = await response.json();
        if (data.success) {
          // Update the script in the database and state
          const updatedScript = { ...existingScript, ...data.data };
          setGeneratedScripts(prev => prev.map(s => 
            s._id === existingScript._id ? updatedScript : s
          ));
          
          // Regenerate image prompts for this heading
          await regenerateImagePromptsForHeading(headingNumber, updatedScript.scriptContent);
        }
      }
      
      alert('Selected scripts regenerated successfully!');
      setSelectedHeadingsForRegeneration(new Set());
      setRegenerationInput('');
    } catch (error) {
      console.error('Error regenerating scripts:', error);
      alert('Failed to regenerate scripts. Please try again.');
    } finally {
      setIsRegeneratingScripts(false);
    }
  };

  // Regenerate image prompts for a specific heading
  const regenerateImagePromptsForHeading = async (headingNumber: number, newScriptContent: string) => {
    if (!currentStoryOutline || !token) return;

    try {
      const response = await fetch('/api/story/regenerate-picture-prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          storyOutlineId: currentStoryOutline._id,
          headingNumber: headingNumber,
          scriptContent: newScriptContent
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Update the picture prompts in the state
          setPicturePrompts(prev => {
            const updated = prev.map(promptGroup => {
              if (promptGroup.headingNumber === headingNumber) {
                return {
                  ...promptGroup,
                  prompts: data.data.prompts
                };
              }
              return promptGroup;
            });
            return updated;
          });
          
          console.log(`Image prompts regenerated for heading ${headingNumber}`);
        }
      }
    } catch (error) {
      console.error(`Error regenerating image prompts for heading ${headingNumber}:`, error);
    }
  };

  // Handle double-click to edit
  const handleDoubleClick = (key: string, type: 'outline' | 'script' | 'heading' | 'prompt', currentValue: string) => {
    setEditingField({ key, type });
    setEditValue(currentValue);
  };

  // Handle save after editing
  const handleSave = async () => {
    if (!editingField) return;
    
    setIsSaving(true);
    try {
      const { key, type } = editingField;
      
      if (type === 'outline' && currentStoryOutline) {
        await fetch('/api/story/update-outline', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            storyOutlineId: currentStoryOutline._id,
            outline: editValue
          }),
        });
        setCurrentStoryOutline(prev => prev ? { ...prev, outline: editValue } : null);
      } else if (type === 'script') {
        const scriptId = key.split('_')[1];
        const script = generatedScripts.find(s => s._id === scriptId);
        if (script) {
          await fetch('/api/story/update-script', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              scriptId: scriptId,
              scriptContent: editValue
            }),
          });
          setGeneratedScripts(prev => prev.map(s => 
            s._id === scriptId ? { ...s, scriptContent: editValue } : s
          ));
        }
      } else if (type === 'heading') {
        const headingNumber = parseInt(key.split('_')[1]);
        const heading = extractedHeadings.find(h => h.number === headingNumber);
        if (heading) {
          // Update heading in the outline
          const updatedOutline = currentStoryOutline?.outline.replace(
            new RegExp(`(${headingNumber}\\.\\s+)[^\\n]+`),
            `$1${editValue}`
          );
          if (updatedOutline && currentStoryOutline) {
            setCurrentStoryOutline({ ...currentStoryOutline, outline: updatedOutline });
            await fetch('/api/story/update-outline', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify({
                storyOutlineId: currentStoryOutline._id,
                outline: updatedOutline
              }),
            });
          }
        }
      } else if (type === 'prompt') {
        // Update picture prompt in the database
        const [_, headingNumber, promptNumber] = key.split('_');
        const script = generatedScripts.find(s => s.headingNumber === parseInt(headingNumber));
        if (script) {
          const updatedImagePrompts = script.imagePrompts?.map(p => 
            p.promptNumber === parseInt(promptNumber) 
              ? { ...p, promptText: editValue }
              : p
          ) || [];
          
          await fetch('/api/story/update-script', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              scriptId: script._id,
              imagePrompts: updatedImagePrompts
            }),
          });
          setGeneratedScripts(prev => prev.map(s => 
            s.headingNumber === parseInt(headingNumber) 
              ? { ...s, imagePrompts: updatedImagePrompts }
              : s
          ));
        }
      }
      
      // Clear editing state
      setEditingField(null);
      setEditValue('');
    } catch (error) {
      console.error('Error saving text:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle cancel editing
  const handleCancel = () => {
    setEditingField(null);
    setEditValue('');
  };

  // Toggle heading selection for regeneration
  const toggleHeadingSelection = (headingNumber: number) => {
    setSelectedHeadingsForRegeneration(prev => {
      const newSet = new Set(prev);
      if (newSet.has(headingNumber)) {
        newSet.delete(headingNumber);
      } else {
        newSet.add(headingNumber);
      }
      return newSet;
    });
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      {sidebarOpen && (
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">Story History</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4">
            <button
              onClick={handleNewStory}
              className="w-full mb-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
            >
              + New Story
            </button>
            
            {storyOutlines.map((story) => (
              <div
                key={story._id}
                onClick={() => handleStorySelect(story._id)}
                className={`p-3 rounded-lg cursor-pointer mb-2 text-sm ${
                  currentStoryOutlineId === story._id
                    ? 'bg-blue-100 text-blue-800'
                    : 'hover:bg-gray-100'
                }`}
              >
                                 <div className="font-medium truncate text-gray-900">{story.storyTitle}</div>
                 <div className="text-xs text-gray-800">
                   {new Date(story.createdAt).toLocaleDateString()}
                 </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white shadow-sm border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 lg:hidden"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-800">Wild West Story Generator</h1>
              <p className="text-sm text-gray-800">Welcome, {user?.name}!</p>
            </div>
          </div>
          
          <button
            onClick={logout}
            className="text-gray-600 hover:text-gray-800 px-3 py-1 rounded-lg hover:bg-gray-100"
          >
            Logout
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Story Generation Form */}
            <div className="bg-white border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Generate New Story</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-800 mb-2">
                    Story Title
                  </label>
                                     <input
                     type="text"
                     value={storyTitle}
                     onChange={(e) => setStoryTitle(e.target.value)}
                     placeholder="Enter your Wild West story title..."
                     className="w-full border border-gray-300 text-gray-900 bg-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                   />
                </div>
                
                <button
                  onClick={generateStoryOutline}
                  disabled={isGeneratingOutline || !storyTitle.trim()}
                  className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGeneratingOutline ? 'Generating Story Outline...' : 'Generate Story Outline'}
                </button>
              </div>
            </div>

            {/* Story Outline Display */}
            {currentStoryOutline && (
              <div className="bg-white border rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  {currentStoryOutline.storyTitle}
                </h3>
                
                {/* Regenerate Outline Button */}
                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium text-blue-800 mb-3">Regenerate Story Outline</h4>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={regenerationInput}
                      onChange={(e) => setRegenerationInput(e.target.value)}
                      placeholder="Describe what changes you want in the outline..."
                      className="flex-1 border border-blue-300 text-gray-900 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={regenerateOutline}
                      disabled={isRegeneratingOutline}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {isRegeneratingOutline ? '🔄 Regenerating...' : '🔄 Regenerate Outline'}
                    </button>
                  </div>
                </div>
                
                <div className="mb-6">
                  <h4 className="font-medium text-gray-800 mb-2">Story Outline</h4>
                                        <div className="bg-gray-50 p-4 rounded-lg">
                        {editingField?.key === 'outline' ? (
                          <div className="space-y-3">
                            <textarea
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-full min-h-64 border border-gray-300 text-gray-900 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none font-mono text-sm"
                              placeholder="Edit the story outline..."
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                              >
                                {isSaving ? '💾 Saving...' : '💾 Save'}
                              </button>
                              <button
                                onClick={handleCancel}
                                className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                              >
                                ❌ Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onDoubleClick={() => handleDoubleClick('outline', 'outline', currentStoryOutline.outline)}
                            className="w-full min-h-64 border border-transparent text-gray-900 bg-white rounded-lg px-3 py-2 font-mono text-sm cursor-pointer hover:border-gray-300"
                          >
                            {currentStoryOutline.outline}
                          </div>
                        )}
                      </div>
                </div>

                {/* Extracted Headings Display */}
                {extractedHeadings.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-medium text-gray-800 mb-2">
                      Extracted Headings ({extractedHeadings.length})
                    </h4>
                    
                    {/* Regenerate Scripts Section */}
                    {generatedScripts.length > 0 && (
                      <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h5 className="font-medium text-green-800 mb-3">Regenerate Specific Scripts</h5>
                        <div className="flex flex-col gap-3">
                          <input
                            type="text"
                            value={regenerationInput}
                            onChange={(e) => setRegenerationInput(e.target.value)}
                            placeholder="Describe what changes you want in the selected scripts..."
                            className="w-full border border-green-300 text-gray-900 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                          />
                          <div className="flex flex-wrap gap-2">
                            {extractedHeadings.map((heading) => {
                              const existingScript = generatedScripts.find(s => s.headingName === heading.name);
                              return (
                                <label key={heading.number} className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedHeadingsForRegeneration.has(heading.number)}
                                    onChange={() => toggleHeadingSelection(heading.number)}
                                    disabled={!existingScript}
                                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                                  />
                                  <span className={`text-sm ${existingScript ? 'text-gray-900' : 'text-gray-400'}`}>
                                    {heading.number}. {heading.name}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                          <button
                            onClick={regenerateScripts}
                            disabled={isRegeneratingScripts || selectedHeadingsForRegeneration.size === 0 || !regenerationInput.trim()}
                            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isRegeneratingScripts ? '🔄 Regenerating Scripts...' : '🔄 Regenerate Selected Scripts'}
                          </button>
                        </div>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {extractedHeadings.map((heading) => {
                        const existingScript = generatedScripts.find(s => s.headingName === heading.name);
                        return (
                          <div key={heading.number} className="border rounded-md p-3">
                            {editingField?.key === `heading_${heading.number}` ? (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-full font-medium text-sm text-gray-900 border border-blue-500 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                  placeholder="Edit heading name..."
                                />
                                <div className="flex gap-1">
                                  <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                                  >
                                    {isSaving ? '💾' : '💾'}
                                  </button>
                                  <button
                                    onClick={handleCancel}
                                    className="bg-gray-500 text-white px-2 py-1 rounded text-xs hover:bg-gray-600"
                                  >
                                    ❌
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div
                                onDoubleClick={() => handleDoubleClick(`heading_${heading.number}`, 'heading', heading.name)}
                                className="w-full font-medium text-sm text-gray-900 border border-transparent hover:border-gray-300 rounded px-2 py-1 cursor-pointer"
                              >
                                {heading.name}
                              </div>
                            )}
                            <p className="text-xs text-gray-800 mb-2 mt-1">
                              Target: {heading.wordCount} words
                            </p>
                            {existingScript ? (
                              <div className="text-xs text-green-600">
                                ✓ Script generated ({existingScript.wordCount} words)
                              </div>
                            ) : (
                              <div className="text-xs text-gray-700">
                                Script not generated yet
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Generate Voiceover Script Button */}
                <div className="text-center">
                  <button
                    onClick={generateVoiceoverScript}
                    disabled={isGeneratingScript}
                    className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 text-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isGeneratingScript ? '🎭 Generating Scripts...' : '🎭 Generate Voiceover Script'}
                  </button>
                  <p className="text-sm text-gray-800 mt-2">
                    {isGeneratingScript 
                      ? `Generating voiceover scripts... (${generatedScripts.length} completed)`
                      : 'Click to generate the full voiceover script for your story'
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Generated Scripts */}
            {generatedScripts.length > 0 && (
              <div className="bg-white border rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Generated Voiceover Scripts</h3>
                
                <div className="space-y-4">
                  {generatedScripts.map((script) => (
                    <div key={script._id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900">
                          {script.headingNumber}. {script.headingName}
                        </h4>
                        <span className="text-sm text-gray-800">
                          {script.wordCount}/{script.targetWordCount} words
                        </span>
                      </div>
                      <div className="bg-gray-50 p-3 rounded border">
                        {editingField?.key === `script_${script._id}` ? (
                          <div className="space-y-3">
                            <textarea
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="w-full min-h-32 border border-gray-300 text-gray-900 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                              placeholder="Edit the script content..."
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
                              >
                                {isSaving ? '💾 Saving...' : '💾 Save'}
                              </button>
                              <button
                                onClick={handleCancel}
                                className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600"
                              >
                                ❌ Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onDoubleClick={() => handleDoubleClick(`script_${script._id}`, 'script', script.scriptContent)}
                            className="w-full min-h-32 border border-transparent text-gray-900 bg-white rounded-lg px-3 py-2 cursor-pointer hover:border-gray-300 resize-none"
                          >
                            {script.scriptContent}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                                 {/* Generate Picture Prompts Button - Only show when all scripts are ready */}
                 {generatedScripts.length === extractedHeadings.length && extractedHeadings.length > 0 && !showPicturePrompts && (
                   <div className="mt-6 text-center">
                     <button
                       onClick={generatePicturePrompts}
                       disabled={isGeneratingPrompts}
                       className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 text-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                       {isGeneratingPrompts ? '🎨 Generating Picture Prompts...' : '🎨 Generate Picture Prompts'}
                     </button>
                     <p className="text-sm text-gray-800 mt-2">
                       {isGeneratingPrompts 
                         ? `Generating 3 picture prompts for ${extractedHeadings.length} headings... This may take several minutes.`
                         : `Click to generate 3 image prompts for each of the ${extractedHeadings.length} headings`
                       }
                     </p>
                     {isGeneratingPrompts && (
                       <div className="mt-4">
                         <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                         <p className="text-xs text-gray-600 mt-2">Processing... Please be patient</p>
                       </div>
                     )}
                   </div>
                 )}

                                 {/* Show existing prompts if they exist */}
                 {showPicturePrompts && picturePrompts.length > 0 && (
                   <div className="mt-6 text-center">
                     <p className="text-sm text-green-600">
                       ✓ Picture prompts already generated for all headings
                     </p>
                     <div className="mt-2 space-x-2">
                       <button
                         onClick={() => loadPicturePrompts(currentStoryOutline!._id)}
                         className="text-xs text-blue-600 hover:text-blue-800 underline"
                       >
                         🔄 Refresh Picture Prompts
                       </button>
                       <button
                         onClick={() => loadStoryData(currentStoryOutline!._id)}
                         className="text-xs text-green-600 hover:text-green-800 underline"
                       >
                         🔄 Refresh All Story Data
                       </button>
                     </div>
                   </div>
                 )}
              </div>
            )}

            {/* Generated Picture Prompts */}
            {showPicturePrompts && picturePrompts.length > 0 && (
              <div className="bg-white border rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Generated Picture Prompts ({picturePrompts.length} headings)
                </h3>
                
                <div className="space-y-6">
                  {picturePrompts.map((heading) => (
                    <div key={heading.headingNumber} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-3">
                        {heading.headingNumber}. {heading.headingName}
                      </h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {heading.prompts.map((prompt: any) => (
                          <div key={`${heading.headingNumber}-${prompt.promptNumber}`} className="bg-gray-50 p-3 rounded border">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded">
                                {prompt.promptName}
                              </span>
                              <span className="text-xs text-gray-800">
                                Prompt {prompt.promptNumber}
                              </span>
                            </div>
                            {editingField?.key === `prompt_${heading.headingNumber}_${prompt.promptNumber}` ? (
                              <div className="space-y-2">
                                <textarea
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  className="w-full min-h-20 border border-gray-300 text-gray-900 bg-white rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm"
                                  placeholder="Edit the prompt text..."
                                />
                                <div className="flex gap-1">
                                  <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700 disabled:opacity-50"
                                  >
                                    {isSaving ? '💾' : '💾'}
                                  </button>
                                  <button
                                    onClick={handleCancel}
                                    className="bg-gray-500 text-white px-2 py-1 rounded text-xs hover:bg-gray-600"
                                  >
                                    ❌
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div
                                onDoubleClick={() => handleDoubleClick(`prompt_${heading.headingNumber}_${prompt.promptNumber}`, 'prompt', prompt.promptText)}
                                className="w-full min-h-20 border border-transparent text-gray-900 bg-white rounded-lg px-2 py-1 cursor-pointer hover:border-gray-300 resize-none text-sm"
                              >
                                {prompt.promptText}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Loading State for Picture Prompts */}
            {isGeneratingPrompts && (
              <div className="bg-white border rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Generating Picture Prompts</h3>
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-4"></div>
                  <p className="text-gray-800">
                    Generating 3 picture prompts for each heading... This may take a few minutes.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <div ref={messagesEndRef} />
    </div>
  );
}
