import { Router } from 'express';
import { HotRankController } from '../controllers/hotRankController';

const router = Router();

router.get('/', HotRankController.getHotRank);

export default router;
