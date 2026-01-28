import express from 'express';
import { getProfile, updateProfile, followUser } from '../controllers/profileController';
import { protect } from '../middlewares/auth';
import { upload } from '../middlewares/upload';

const router = express.Router();

router.get('/:userId', protect, getProfile);
router.patch('/update', protect, upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'coverPhoto', maxCount: 1 }
]), updateProfile);
router.post('/:userId/follow', protect, followUser);

export default router;
