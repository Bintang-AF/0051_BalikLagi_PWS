const express = require('express');
const router = express.Router();
const storeController = require('../controllers/storeController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', authenticate, storeController.getStores);
router.get('/:id', authenticate, storeController.getStoreById);
router.post('/', authenticate, authorizeRoles('ADMIN_UMKM'), storeController.createStore);
router.put('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), storeController.updateStore);
router.delete('/:id', authenticate, authorizeRoles('ADMIN_UMKM'), storeController.deleteStore);

module.exports = router;