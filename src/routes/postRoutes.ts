import express from 'express';
import { getPosts, createPost, likePost, getComments, addComment, getUserPosts, deletePost } from '../controllers/postController';
import { protect } from '../middlewares/auth';
import { upload } from '../middlewares/upload';

const router = express.Router();

router.get('/', protect, getPosts);
router.get('/user/:userId', protect, getUserPosts);
router.post('/', protect, upload.array('media', 5), createPost);
router.delete('/:id', protect, deletePost);
router.post('/:id/like', protect, likePost);
router.get('/:postId/comments', protect, getComments);
router.post('/:postId/comments', protect, addComment);

export default router;
