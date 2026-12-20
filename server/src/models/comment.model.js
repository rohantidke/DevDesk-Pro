import mongoose from 'mongoose';

const cleanTransform = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const commentSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: [true, 'Incident reference is required.'],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Comment author is required.'],
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Comment content is required.'],
      trim: true,
      minlength: [1, 'Comment cannot be empty.'],
      maxlength: [3000, 'Comment must not exceed 3000 characters.'],
    },
    isInternal: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  },
);

commentSchema.index({ incident: 1, createdAt: 1 });

export const Comment =
  mongoose.models.Comment || mongoose.model('Comment', commentSchema);
export default Comment;
