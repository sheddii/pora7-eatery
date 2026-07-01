const express = require('express');
const router = express.Router();
const {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
} = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { menuItemValidation } = require('../middleware/validationMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getMenuItems);

router.post(
  '/',
  protect,
  authorize('admin'),
  upload.single('image'),
  menuItemValidation,
  createMenuItem
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.single('image'),
  menuItemValidation,
  updateMenuItem
);

router.delete('/:id', protect, authorize('admin'), deleteMenuItem);

module.exports = router;
