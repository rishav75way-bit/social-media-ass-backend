import mongoose, { Schema } from 'mongoose';

const mediaSchema = new Schema({
    url: { type: String, required: true },
}, { timestamps: true });

const postSchema = new Schema({
    content: {
        type: String,
        required: [true, 'Post content is required'],
        trim: true,
    },
    media: [mediaSchema],
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    likesCount: {
        type: Number,
        default: 0,
    },
    commentsCount: {
        type: Number,
        default: 0,
    },
    likedBy: [{
        type: Schema.Types.ObjectId,
        ref: 'User',
    }],
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

const Post = mongoose.model('Post', postSchema);
export default Post;
