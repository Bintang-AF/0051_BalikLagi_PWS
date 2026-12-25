const express = require('express');
const router = express.Router();
const rewardController = require('../controllers/rewardController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', authenticate, rewardController.getRewards);
router.get('/:id', authenticate, rewardController.getRewardById);
router.post('/', authenticate, authorizeRoles('ADMIN_UMKM'), rewardController.createReward);
router.put('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), rewardController.updateReward);
router.delete('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), rewardController.deleteReward);

module.exports = router;