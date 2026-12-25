const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', authenticate, transactionController.getTransactions);
router.get('/:id', authenticate, transactionController.getTransactionById);
router.post('/', authenticate, authorizeRoles('ADMIN_UMKM'), transactionController.createTransaction);
router.put('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), transactionController.updateTransaction);
router.delete('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), transactionController.deleteTransaction);

module.exports = router;