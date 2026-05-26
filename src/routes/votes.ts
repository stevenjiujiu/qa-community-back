import { Router } from 'express';
import { VoteController } from '../controllers/voteController';
import { auth } from '../middleware/auth';

const router = Router();

router.post('/toggle', auth, VoteController.toggle);
router.post('/status', auth, VoteController.checkStatus);

export default router;
