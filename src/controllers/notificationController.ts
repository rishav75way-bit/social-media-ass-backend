import { Response } from 'express';
import Notification from '../models/Notification';
import { AuthRequest } from '../middlewares/auth';
import type { Types } from 'mongoose';

type ObjectId = Types.ObjectId;

type PopulatedUserLean = {
    _id: ObjectId;
    username: string;
    fullName: string;
};

type PopulatedPostLean = {
    _id: ObjectId;
    content: string;
};

type NotificationLean = {
    _id: ObjectId;
    type: 'follow' | 'like' | 'comment';
    sender: PopulatedUserLean;
    post?: PopulatedPostLean | null;
    read: boolean;
    createdAt: Date;
};

export const getNotifications = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = 20;
        const skip = (page - 1) * limit;

        const totalNotifications = await Notification.countDocuments({ user: req.user._id });
        const notifications = await Notification.find({ user: req.user._id })
            .populate('sender', 'username fullName')
            .populate('post', 'content')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean<NotificationLean[]>();

        const mappedNotifications = notifications.map(notifObj => {
            return {
                id: notifObj._id,
                type: notifObj.type,
                sender: {
                    _id: notifObj.sender._id,
                    username: notifObj.sender.username,
                    fullName: notifObj.sender.fullName,
                },
                post: notifObj.post ? {
                    _id: notifObj.post._id,
                    content: notifObj.post.content,
                } : null,
                read: notifObj.read,
                createdAt: notifObj.createdAt,
            };
        });

        res.json({
            success: true,
            data: {
                data: mappedNotifications,
                hasMore: totalNotifications > page * limit,
                total: totalNotifications,
                unreadCount: await Notification.countDocuments({ user: req.user._id, read: false }),
                page,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({ success: false, message: 'Notification not found' });
        }

        if (notification.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        notification.read = true;
        await notification.save();

        res.json({ success: true, data: notification });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const markAllAsRead = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        await Notification.updateMany(
            { user: req.user._id, read: false },
            { read: true }
        );

        res.json({ success: true, data: null, message: 'All notifications marked as read' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};


export const createNotification = async (
    type: 'follow' | 'like' | 'comment',
    userId: string,
    senderId: string,
    postId?: string,
    commentId?: string
) => {
    try {

        if (userId === senderId) return;


        const existing = await Notification.findOne({
            type,
            user: userId,
            sender: senderId,
            post: postId,
            createdAt: { $gte: new Date(Date.now() - 60000) }, 
        });

        if (existing) return;

        await Notification.create({
            type,
            user: userId,
            sender: senderId,
            post: postId,
            comment: commentId,
        });
    } catch (error) {
        console.error('Error creating notification:', error);
    }
};
