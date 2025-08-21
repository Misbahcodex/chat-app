import mongoose, { Schema, Document } from 'mongoose';

export interface IStoryScript extends Document {
  userId: mongoose.Types.ObjectId;
  parentId: mongoose.Types.ObjectId; // Points to StoryOutline
  headingName: string;
  headingDescription: string;
  scriptContent: string;
  wordCount: number;
  targetWordCount: number;
  headingNumber: number;
  status: string;
  imagePrompts: {
    promptName: string;
    promptText: string;
    promptNumber: number;
    imageUrl: string | null;
  }[];
  createdAt: Date;
  updatedAt: Date;
}

const StoryScriptSchema = new Schema<IStoryScript>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  parentId: {
    type: Schema.Types.ObjectId,
    ref: 'StoryOutline',
    required: true, // Must have a parent StoryOutline
  },
  headingName: {
    type: String,
    required: true,
  },
  headingDescription: {
    type: String,
    required: true,
  },
  scriptContent: {
    type: String,
    required: true,
  },
  wordCount: {
    type: Number,
    required: true,
    default: 0,
  },
  targetWordCount: {
    type: Number,
    required: true,
  },
  headingNumber: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ['generated', 'in_progress', 'completed'],
    default: 'generated',
  },
  imagePrompts: [{
    promptName: {
      type: String,
      required: true,
    },
    promptText: {
      type: String,
      required: true,
    },
    promptNumber: {
      type: Number,
      required: true,
      enum: [1, 2, 3],
    },
    imageUrl: {
      type: String,
      default: null,
    },
  }],
}, {
  timestamps: true,
});

export default mongoose.models.StoryScript || mongoose.model<IStoryScript>('StoryScript', StoryScriptSchema);
