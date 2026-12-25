const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middlewares/authMiddleware');

router.post('/', authenticate, chatController.chatWithAssistant);

module.exports = router;