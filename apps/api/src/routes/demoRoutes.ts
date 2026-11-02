import { Router } from 'express';
import { DemoController } from '../controllers/demoController';

const router = Router();

router.get('/scenario', DemoController.getScenario);
router.post('/reset', DemoController.resetDemoState);

export default router;
