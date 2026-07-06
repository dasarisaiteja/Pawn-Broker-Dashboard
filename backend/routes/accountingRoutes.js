import express from 'express';
import { getDayBook } from '../controllers/accountingController.js';

const router = express.Router();

router.get('/daybook', getDayBook);

export default router;
