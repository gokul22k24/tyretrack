import { Router } from 'express';
import {
  listTyres,
  getTyre,
  createTyre,
  registerTyreSet,
  updateTyre,
  retireTyre,
  updateReading,
  listPressureHistory,
  createPressureReading,
  listTreadHistory,
  createTreadReading,
  deleteTyre,
} from '../controllers/tyre.controller.js';

const router = Router();

router.get('/', listTyres);
router.get('/pressure-history', listPressureHistory);
router.post('/pressure-history', createPressureReading);
router.get('/tread-history', listTreadHistory);
router.post('/tread-history', createTreadReading);
router.post('/register-set', registerTyreSet);
router.get('/:id', getTyre);
router.post('/', createTyre);
router.put('/:id', updateTyre);
router.patch('/:id/retire', retireTyre);
router.patch('/:id/reading', updateReading);
router.delete('/:id', deleteTyre);

export default router;
