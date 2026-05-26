import { Router } from 'express';
import { ArticleController } from '../controllers/articleController';
import { auth } from '../middleware/auth';
import { optionalAuth } from '../middleware/optionalAuth';

const router = Router();

router.get('/search', optionalAuth, ArticleController.search);
router.get('/my', auth, ArticleController.getMyArticles);
router.get('/', optionalAuth, ArticleController.getAll);
router.post('/', auth, ArticleController.create);
router.get('/:id', optionalAuth, ArticleController.getById);
router.put('/:id', auth, ArticleController.update);
router.delete('/:id', auth, ArticleController.delete);

export default router;
