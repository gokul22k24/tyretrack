import { Router } from 'express';
import { aiStatus, listAnalyses, analyzeTyrePhoto } from '../controllers/ai.controller.js';

const router = Router();

router.get('/status', aiStatus);
router.get('/analyses', listAnalyses);
router.post('/analyze-tyre', analyzeTyrePhoto);

export default router;
