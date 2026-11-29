const express = require('express');
const router = express.Router();
const item = require('../controllers/itemController');
const protect = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.get('/', item.getItems);
router.get('/my', protect, item.getMyItems);
router.get('/:id', item.getItemById);
router.post('/', protect, upload, item.createItem);
router.put('/:id', protect, upload, item.updateItem);
router.patch('/:id/status', protect, item.updateStatus);
router.delete('/:id', protect, item.deleteItem);

module.exports = router;