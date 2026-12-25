const express = require('express');
const router = express.Router();
const memberCardController = require('../controllers/memberCardController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', authenticate, memberCardController.getMemberCards);
router.get('/:id', authenticate, memberCardController.getMemberCardById);
router.post('/', authenticate, memberCardController.createMemberCard);
router.put('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), memberCardController.updateMemberCard);
router.delete('/:id', authenticate, memberCardController.deleteMemberCard);

module.exports = router;