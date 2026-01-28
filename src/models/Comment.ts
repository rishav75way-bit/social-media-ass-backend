import mongoose, { Schema } from 'mongoose';

const commentSchema = new Schema({
    content: {
        type: String,
        required: [true, 'Comment content is required'],
        trim: true,
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    post: {
        type: Schema.Types.ObjectId,
        ref: 'Post',
        required: true,
    },
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

const Comment = mongoose.model('Comment', commentSchema);
export default Comment;
