import { Router } from 'express';
import {
  listTyres,
  getTyre,
  createTyre,
  updateTyre,
  retireTyre,
  updateReading,
  deleteTyre,
} from '../controllers/tyre.controller.js';

const router = Router();

router.get('/', listTyres);
router.get('/:id', getTyre);
router.post('/', createTyre);
router.put('/:id', updateTyre);
router.patch('/:id/retire', retireTyre);
router.patch('/:id/reading', updateReading);
router.delete('/:id', deleteTyre);

export default router;
