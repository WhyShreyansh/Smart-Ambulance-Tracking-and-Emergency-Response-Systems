import { Router } from 'express';
import { RouteController } from '../controllers/routeController';

const router = Router();

router.get('/calculate', RouteController.calculateRoute);
router.get('/geocode', RouteController.searchAddress);
router.get('/reverse-geocode', RouteController.reverseGeocode);

export default router;
