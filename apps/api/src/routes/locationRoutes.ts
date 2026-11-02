import { Router } from 'express';
import { LocationController } from '../controllers/locationController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();

router.post('/update', authenticateJwt, LocationController.updateLocation);
router.get('/nearby-alerts', authenticateJwt, LocationController.getNearbyAlerts);

export default router;
