import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware';
import { enrollStudent, unenrollStudent, unenrollSelf, getCourseEnrollments, getMyEnrollments } from '../controllers/enrollment.controller';

const router = express.Router();
router.use(protect);

router.post('/',                                    authorize('admin', 'student'), enrollStudent);
router.delete('/:studentId/:courseId',              authorize('admin'), unenrollStudent);
router.delete('/my/:courseId',                      authorize('student'), unenrollSelf);
router.get('/course/:courseId',                     authorize('admin', 'faculty'), getCourseEnrollments);
router.get('/my',                                   authorize('student'), getMyEnrollments);

export default router;
