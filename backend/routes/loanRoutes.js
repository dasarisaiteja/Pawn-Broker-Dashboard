import express from 'express';
import { createLoan, getAllLoans, getLoanDetails } from '../controllers/loanController.js';

const router = express.Router();

router.post('/', createLoan);
router.get('/', getAllLoans);
router.get('/:id', getLoanDetails);

export default router;
