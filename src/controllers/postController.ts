import { Response } from 'express';
import Post from '../models/Post';
import Comment from '../models/Comment';
import { AuthRequest } from '../middlewares/auth';
import { postSchema, commentSchema } from '../utils/validators';
import { createNotification } from './notificationController';
import type { Types } from 'mongoose';

type ObjectId = Types.ObjectId;

type PopulatedUserLean = {
    _id: ObjectId;
    username: string;
    fullName: string;
    avatar?: string;
};

type PostMediaLean = {
    _id: ObjectId;
    url: string;
};

type PostLean = {
    _id: ObjectId;
    content: string;
    media: PostMediaLean[];
    likesCount: number;
    commentsCount: number;
    likedBy: ObjectId[];
    user: PopulatedUserLean;
    createdAt: Date;
    updatedAt: Date;
};

export const getPosts = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;

        const totalPosts = await Post.countDocuments();
        const posts = await Post.find()
            .populate('user', 'username fullName avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean<PostLean[]>();

        const currentUserId = req.user._id.toString();
        const mappedPosts = posts.map(postObj => {
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            return {
                id: postObj._id,
                content: postObj.content,
                media: postObj.media.map((m) => ({
                    id: m._id,
                    url: m.url.startsWith('http') ? m.url : `${baseUrl}${m.url}`
                })),
                likesCount: postObj.likesCount,
                commentsCount: postObj.commentsCount,
                isLiked: postObj.likedBy.some((id) => id.toString() === currentUserId),
                user: {
                    _id: postObj.user._id,
                    username: postObj.user.username,
                    fullName: postObj.user.fullName,
                },
                createdAt: postObj.createdAt,
                userId: postObj.user._id,
            };
        });

        res.json({
            success: true,
            data: {
                data: mappedPosts,
                hasMore: totalPosts > page * limit,
                total: totalPosts,
                page,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const createPost = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const result = postSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({ success: false, message: result.error.errors[0].message });
        }

        const { content } = result.data;
        const files = req.files as Express.Multer.File[];
        const media = files?.map(file => ({
            url: `/uploads/${file.filename}`,
        })) || [];

        const post = await Post.create({
            content,
            media,
            user: req.user._id,
        });

        const populatedPost = await Post.findById(post._id)
            .populate('user', 'username fullName')
            .lean<PostLean | null>();
        if (!populatedPost) {
            return res.status(404).json({ success: false, message: 'Post not found' });
        }
        const baseUrl = `${req.protocol}://${req.get('host')}`;

        res.status(201).json({
            success: true,
            data: {
                id: populatedPost._id,
                content: populatedPost.content,
                media: populatedPost.media.map((m) => ({
                    id: m._id,
                    url: m.url.startsWith('http') ? m.url : `${baseUrl}${m.url}`
                })),
                likesCount: populatedPost.likesCount,
                commentsCount: populatedPost.commentsCount,
                isLiked: false,
                user: {
                    _id: populatedPost.user._id,
                    username: populatedPost.user.username,
                    fullName: populatedPost.user.fullName,
                },
                createdAt: populatedPost.createdAt,
                userId: populatedPost.user._id,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const likePost = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ success: false, message: 'Post not found' });
        }

        const currentUserObjectId = req.user._id;
        const currentUserId = req.user._id.toString();
        const isLiked = post.likedBy.includes(currentUserObjectId);

        if (isLiked) {
            post.likedBy = post.likedBy.filter(id => id.toString() !== currentUserId);
            post.likesCount = Math.max(0, post.likesCount - 1);
        } else {
            post.likedBy.push(currentUserObjectId);
            post.likesCount += 1;
        }

        await post.save();


        if (!isLiked) {
            await createNotification('like', post.user.toString(), currentUserId, post._id.toString());
        }

        res.json({
            success: true,
            data: {
                likesCount: post.likesCount,
                isLiked: !isLiked,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const getComments = async (req: AuthRequest, res: Response) => {
    try {
        const comments = await Comment.find({ post: req.params.postId })
            .populate('user', 'fullName avatar')
            .sort({ createdAt: 1 });

        const mappedComments = comments.map(comment => {
            const commentObj = comment.toObject();
            return {
                id: commentObj._id,
                content: commentObj.content,
                user: commentObj.user,
                createdAt: commentObj.createdAt,
            };
        });

        res.json({ success: true, data: mappedComments });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const addComment = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const result = commentSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({ success: false, message: result.error.errors[0].message });
        }

        const { content } = result.data;
        const post = await Post.findById(req.params.postId);

        if (!post) {
            return res.status(404).json({ success: false, message: 'Post not found' });
        }

        const comment = await Comment.create({
            content,
            user: req.user._id,
            post: post._id,
        });

        post.commentsCount += 1;
        await post.save();

        const populatedComment = await Comment.findById(comment._id).populate('user', 'fullName avatar');


        await createNotification('comment', post.user.toString(), req.user._id.toString(), post._id.toString(), comment._id.toString());

        res.status(201).json({
            success: true,
            data: {
                id: populatedComment!._id,
                content: populatedComment!.content,
                user: populatedComment!.user,
                createdAt: populatedComment!.createdAt,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const getUserPosts = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const page = parseInt(req.query.page as string) || 1;
        const limit = 10;
        const skip = (page - 1) * limit;

        const userId = req.params.userId;

        const totalPosts = await Post.countDocuments({ user: userId });
        const posts = await Post.find({ user: userId })
            .populate('user', 'username fullName avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean<PostLean[]>();

        const currentUserId = req.user._id.toString();
        const mappedPosts = posts.map(postObj => {
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            return {
                id: postObj._id,
                content: postObj.content,
                media: postObj.media.map((m) => ({
                    id: m._id,
                    url: m.url.startsWith('http') ? m.url : `${baseUrl}${m.url}`
                })),
                likesCount: postObj.likesCount,
                commentsCount: postObj.commentsCount,
                isLiked: postObj.likedBy.some((id) => id.toString() === currentUserId),
                user: {
                    _id: postObj.user._id,
                    username: postObj.user.username,
                    fullName: postObj.user.fullName,
                },
                createdAt: postObj.createdAt,
                userId: postObj.user._id,
            };
        });

        res.json({
            success: true,
            data: {
                data: mappedPosts,
                hasMore: totalPosts > page * limit,
                total: totalPosts,
                page,
            },
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const deletePost = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({ success: false, message: 'Post not found' });
        }

        if (post.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
        }

        await Post.deleteOne({ _id: post._id });
        await Comment.deleteMany({ post: post._id });

        res.json({
            success: true,
            data: null,
            message: 'Post deleted successfully',
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};
