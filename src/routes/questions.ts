import { Router } from 'express';
import { QuestionController } from '../controllers/questionController';
import { auth } from '../middleware/auth';
import { optionalAuth } from '../middleware/optionalAuth';

const router = Router();

router.get('/search', optionalAuth, QuestionController.search);
router.get('/my', auth, QuestionController.getMyQuestions);
router.get('/', optionalAuth, QuestionController.getAll);
router.post('/', auth, QuestionController.create);
router.get('/:id', optionalAuth, QuestionController.getById);

export default router;
