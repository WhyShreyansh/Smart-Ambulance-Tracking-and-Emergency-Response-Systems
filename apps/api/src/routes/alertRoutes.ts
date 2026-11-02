import { Router } from 'express';
import { AlertController } from '../controllers/alertController';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware';
import { UserRole } from '@ambulane/shared';

const router = Router();

// Driver only endpoints
router.post(
  '/activate',
  authenticateJwt,
  requireRole(UserRole.AMBULANCE_DRIVER),
  AlertController.activateAlert
);

router.post(
  '/deactivate',
  authenticateJwt,
  requireRole(UserRole.AMBULANCE_DRIVER),
  AlertController.deactivateAlert
);

// All authenticated users can view active alerts and acknowledge
router.get('/active', authenticateJwt, AlertController.getActiveAlerts);
router.get('/:id', authenticateJwt, AlertController.getAlertById);
router.post('/:id/acknowledge', authenticateJwt, AlertController.acknowledgeAlert);

export default router;
