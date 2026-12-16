import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware';
import { listAuditLogs } from '../controllers/audit.controller';

const router = express.Router();
router.use(protect, authorize('admin'));
router.get('/', listAuditLogs);

export default router;
