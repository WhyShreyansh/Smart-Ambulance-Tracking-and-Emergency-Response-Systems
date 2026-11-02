import { Router } from 'express';
import authRoutes from './authRoutes';
import tripRoutes from './tripRoutes';
import alertRoutes from './alertRoutes';
import locationRoutes from './locationRoutes';
import hospitalRoutes from './hospitalRoutes';
import routeRoutes from './routeRoutes';
import demoRoutes from './demoRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/trips', tripRoutes);
router.use('/alerts', alertRoutes);
router.use('/location', locationRoutes);
router.use('/hospitals', hospitalRoutes);
router.use('/routes', routeRoutes);
router.use('/demo', demoRoutes);

router.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'Smart Ambulance Mobility API',
    timestamp: new Date().toISOString()
  });
});

export default router;
