const express = require('express');
const router = express.Router();
const tx = require('../controllers/transactionController');
const protect = require('../middleware/authMiddleware');

router.post('/', protect, tx.markSold);
router.get('/my', protect, tx.getMyTransactions);
router.get('/seller/:sellerId', tx.getSellerSummary);
router.patch('/:id/confirm', protect, tx.confirmPurchase);
router.patch('/:id/reject', protect, tx.rejectPurchase);
router.post('/:id/review', protect, tx.addReview);

module.exports = router;