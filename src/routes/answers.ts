import { Router } from 'express';
import { AnswerController } from '../controllers/answerController';
import { auth } from '../middleware/auth';
import { optionalAuth } from '../middleware/optionalAuth';

const router = Router({ mergeParams: true });

router.get('/', optionalAuth, AnswerController.getByQuestionId);
router.post('/', auth, AnswerController.create);
router.post('/:id/accept', auth, AnswerController.accept);

export default router;
