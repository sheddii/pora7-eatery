const express = require('express');
const router = express.Router();
const {
  addReview,
  getReviewsByMenuItem,
  updateReview,
  deleteReview
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { reviewValidation } = require('../middleware/validationMiddleware');

router.post('/:menuItemId', protect, authorize('customer'), reviewValidation, addReview);
router.get('/:menuItemId', getReviewsByMenuItem);
router.put('/:id', protect, authorize('customer'), reviewValidation, updateReview);
router.delete('/:id', protect, authorize('customer'), deleteReview);

module.exports = router;
