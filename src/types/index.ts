export interface ChatMessage {
  _id: string;
  question: string;
  answer: string;
  timestamp: string;
}

export interface ChatResponse {
  success: boolean;
  data: ChatMessage;
  error?: string;
}

export interface ChatHistoryResponse {
  success: boolean;
  data: ChatMessage[];
  error?: string;
}

export interface ImagePrompt {
  promptName: string;
  promptText: string;
  promptNumber: number;
  imageUrl: string | null;
}

export interface StoryScriptWithPrompts {
  _id: string;
  parentId: string;
  headingName: string;
  headingDescription: string;
  scriptContent: string;
  wordCount: number;
  targetWordCount: number;
  headingNumber: number;
  status: string;
  imagePrompts: ImagePrompt[];
  createdAt: string;
  updatedAt: string;
}
