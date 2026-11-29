const express = require('express');
const router = express.Router();
const chat = require('../controllers/chatController');
const protect = require('../middleware/authMiddleware');

router.post('/', protect, chat.startChat);
router.get('/', protect, chat.getMyChats);
router.get('/:id/messages', protect, chat.getMessages);
router.post('/:id/messages', protect, chat.sendMessage);

module.exports = router;