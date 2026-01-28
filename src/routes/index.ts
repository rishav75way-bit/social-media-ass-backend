import express from 'express';
import authRoutes from './authRoutes';
import postRoutes from './postRoutes';
import profileRoutes from './profileRoutes';
import notificationRoutes from './notificationRoutes';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/posts', postRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationRoutes);

export default router;
