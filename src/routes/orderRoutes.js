const express = require('express');
const router = express.Router();
const {
  placeOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { orderValidation, orderStatusValidation } = require('../middleware/validationMiddleware');

router.post('/', protect, authorize('customer'), orderValidation, placeOrder);
router.get('/user', protect, getUserOrders);
router.get('/', protect, authorize('admin'), getAllOrders);
router.put('/:id/status', protect, authorize('admin'), orderStatusValidation, updateOrderStatus);

module.exports = router;
