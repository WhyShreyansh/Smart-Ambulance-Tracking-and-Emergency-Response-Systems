import { Router } from 'express';
import { TripController } from '../controllers/tripController';
import { authenticateJwt, requireRole } from '../middleware/authMiddleware';
import { UserRole } from '@ambulane/shared';

const router = Router();

// Driver only endpoints
router.post(
  '/',
  authenticateJwt,
  requireRole(UserRole.AMBULANCE_DRIVER),
  TripController.createTrip
);

router.post(
  '/:id/start',
  authenticateJwt,
  requireRole(UserRole.AMBULANCE_DRIVER),
  TripController.startTrip
);

router.post(
  '/:id/complete',
  authenticateJwt,
  requireRole(UserRole.AMBULANCE_DRIVER),
  TripController.completeTrip
);

// Authenticated queries
router.get('/active', authenticateJwt, TripController.getActiveTrip);
router.get('/corridor-point', authenticateJwt, TripController.getActiveCorridorPoint);
router.get('/history', authenticateJwt, TripController.getTripHistory);
router.get('/:id', authenticateJwt, TripController.getTripById);

export default router;
