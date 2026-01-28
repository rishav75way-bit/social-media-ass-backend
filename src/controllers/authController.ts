import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { registerSchema, loginSchema } from '../utils/validators';
import { AuthRequest } from '../middlewares/auth';

const generateToken = (id: string) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
        expiresIn: '30d',
    });
};

export const register = async (req: Request, res: Response) => {
    try {
        const result = registerSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({ success: false, message: result.error.errors[0].message });
        }

        const { username, fullName, email, password } = result.data;

        const userExists = await User.findOne({ $or: [{ email }, { username }] });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        const user = await User.create({
            username,
            fullName,
            email,
            password,
        });

        if (user) {
            res.status(201).json({
                success: true,
                data: {
                    user: {
                        id: user._id,
                        username: user.username,
                        fullName: user.fullName,
                        email: user.email,
                        avatar: user.avatar,
                    },
                    token: generateToken(user._id.toString()),
                },
            });
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const result = loginSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({ success: false, message: result.error.errors[0].message });
        }

        const { email, password } = result.data;

        const user = await User.findOne({ email }).select('+password');

        if (user && (await user.matchPassword(password))) {
            res.json({
                success: true,
                data: {
                    user: {
                        id: user._id,
                        username: user.username,
                        fullName: user.fullName,
                        email: user.email,
                        avatar: user.avatar,
                    },
                    token: generateToken(user._id.toString()),
                },
            });
        } else {
            res.status(401).json({ success: false, message: 'Invalid email or password' });
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};

export const getMe = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authorized' });
        }

        const user = await User.findById(req.user._id);
        if (user) {
            res.json({
                success: true,
                data: {
                    id: user._id,
                    username: user.username,
                    fullName: user.fullName,
                    email: user.email,
                    avatar: user.avatar,
                },
            });
        } else {
            res.status(404).json({ success: false, message: 'User not found' });
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : 'An error occurred';
        res.status(500).json({ success: false, message });
    }
};
