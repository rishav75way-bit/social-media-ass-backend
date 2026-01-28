import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
    type: 'follow' | 'like' | 'comment';
    user: mongoose.Types.ObjectId;
    sender: mongoose.Types.ObjectId;
    post?: mongoose.Types.ObjectId;
    comment?: mongoose.Types.ObjectId;
    read: boolean;
    createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        type: {
            type: String,
            enum: ['follow', 'like', 'comment'],
            required: true,
        },
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        sender: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        post: {
            type: Schema.Types.ObjectId,
            ref: 'Post',
        },
        comment: {
            type: Schema.Types.ObjectId,
            ref: 'Comment',
        },
        read: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);


notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

export default mongoose.model<INotification>('Notification', notificationSchema);
