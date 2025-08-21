import mongoose, { Schema, Document } from 'mongoose';

export interface IStoryOutline extends Document {
  userId: mongoose.Types.ObjectId;
  parentId: null; // Always null for parent documents
  storyTitle: string;
  outline: string;
  totalHeadings: number;
  completedHeadings: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const StoryOutlineSchema = new Schema<IStoryOutline>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  parentId: {
    type: Schema.Types.ObjectId,
    default: null, // Parent documents always have null parentId
  },
  storyTitle: {
    type: String,
    required: true,
  },
  outline: {
    type: String,
    required: true,
  },
  totalHeadings: {
    type: Number,
    required: true,
    default: 0,
  },
  completedHeadings: {
    type: Number,
    required: true,
    default: 0,
  },
  status: {
    type: String,
    required: true,
    enum: ['outline', 'in_progress', 'completed'],
    default: 'outline',
  },
}, {
  timestamps: true,
});

export default mongoose.models.StoryOutline || mongoose.model<IStoryOutline>('StoryOutline', StoryOutlineSchema);
