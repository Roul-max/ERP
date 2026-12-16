import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.middleware';
import { atRiskStudents, feeDefaultRisk, askAI } from '../controllers/ai.controller';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/risk-students', atRiskStudents);
router.get('/fee-defaults', feeDefaultRisk);
router.post('/ask', askAI);

export default router;
