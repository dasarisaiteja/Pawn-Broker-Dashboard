import express from 'express';
import { receivePayment, getPaymentsForLoan } from '../controllers/paymentController.js';

const router = express.Router();

router.post('/', receivePayment);
router.get('/loan/:loanId', getPaymentsForLoan);

export default router;
