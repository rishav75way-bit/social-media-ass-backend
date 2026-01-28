import { Response } from 'express';
import User from '../models/User';
import Post from '../models/Post';
import { AuthRequest } from '../middlewares/auth';
import { profileUpdateSchema } from '../utils/validators';
import { createNotification } from './notificationController';

export const getProfile = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const user = await User.findById(req.params.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const postsCount = await Post.countDocuments({ user: user._id });

        res.json({
            success: true,
            data: {
                ...user.toJSON(),
                postsCount,
                isFollowing: user.followers.includes(req.user._id),
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const result = profileUpdateSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({ success: false, message: result.error.errors[0].message });
        }

        const { fullName, bio } = result.data;
        const updates: { fullName: string; bio?: string; avatar?: string } = { fullName };
        if (bio !== undefined) {
            updates.bio = bio;
        }

        if (req.files) {
            const files = req.files as { [fieldname: string]: Express.Multer.File[] };
            if (files['avatar']) {
                updates.avatar = `/uploads/${files['avatar'][0].filename}`;
            }
        }

        const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });

        res.json({
            success: true,
            data: user,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const followUser = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        if (req.params.userId === req.user._id.toString()) {
            return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
        }

        const userToFollow = await User.findById(req.params.userId);
        const currentUser = await User.findById(req.user._id);

        if (!userToFollow || !currentUser) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isFollowing = currentUser.following.includes(userToFollow._id);

        if (isFollowing) {

            currentUser.following = currentUser.following.filter(id => id.toString() !== userToFollow._id.toString());
            userToFollow.followers = userToFollow.followers.filter(id => id.toString() !== currentUser._id.toString());
        } else {

            currentUser.following.push(userToFollow._id);
            userToFollow.followers.push(currentUser._id);
        }

        await currentUser.save();
        await userToFollow.save();


        if (!isFollowing) {
            await createNotification('follow', userToFollow._id.toString(), currentUser._id.toString());
        }

        res.json({
            success: true,
            data: { isFollowing: !isFollowing },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};
