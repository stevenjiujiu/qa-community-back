import { Router } from 'express';
import { TagController } from '../controllers/tagController';

const router = Router();

router.get('/', TagController.getAllTags);
router.get('/search', TagController.searchByTag);

export default router;
