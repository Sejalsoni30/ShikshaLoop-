import { Router } from 'express';
import * as mistakeController from '../controllers/mistakeController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { mistakeUpdateSchema } from '../validators/aiValidators.js';

const router = Router();

router.use(authenticate);

router.patch('/:mistakeId', validate(mistakeUpdateSchema), mistakeController.updateMistakeRecord);

export default router;
