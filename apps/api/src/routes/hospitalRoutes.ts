import { Router } from 'express';
import { HospitalController } from '../controllers/hospitalController';
import { authenticateJwt } from '../middleware/authMiddleware';

const router = Router();

router.get('/', authenticateJwt, HospitalController.getAllHospitals);
router.get('/search', authenticateJwt, HospitalController.searchHospitals);

export default router;
