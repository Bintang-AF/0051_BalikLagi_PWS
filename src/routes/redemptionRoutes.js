const express = require('express');
const router = express.Router();
const redemptionController = require('../controllers/redemptionController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', authenticate, redemptionController.getRedemptions);
router.get('/:id', authenticate, redemptionController.getRedemptionById);
router.post('/', authenticate, authorizeRoles('CUSTOMER'), redemptionController.createRedemption);
router.put('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), redemptionController.updateRedemptionStatus);
router.delete('/:id', authenticate, authorizeRoles('CUSTOMER'), redemptionController.deleteRedemption);

module.exports = router;