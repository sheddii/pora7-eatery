const Review = require('../models/Review');
const MenuItem = require('../models/MenuItem');

// @desc    Add review for menu item
// @route   POST /api/reviews/:menuItemId
// @access  Private (Customer)
const addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const menuItemId = req.params.menuItemId;

    const menuItem = await MenuItem.findById(menuItemId);
    if (!menuItem) {
      res.status(404);
      return next(new Error('Menu item not found'));
    }

    // Check if user already reviewed this menu item
    const alreadyReviewed = await Review.findOne({
      user: req.user._id,
      menuItem: menuItemId
    });

    if (alreadyReviewed) {
      res.status(400);
      return next(new Error('You have already reviewed this menu item'));
    }

    const review = await Review.create({
      user: req.user._id,
      menuItem: menuItemId,
      rating,
      comment
    });

    res.status(201).json({
      success: true,
      data: review
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for menu item
// @route   GET /api/reviews/:menuItemId
// @access  Public
const getReviewsByMenuItem = async (req, res, next) => {
  try {
    const menuItemId = req.params.menuItemId;

    const reviews = await Review.find({ menuItem: menuItemId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private (Customer own review)
const updateReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    let review = await Review.findById(req.params.id);

    if (!review) {
      res.status(404);
      return next(new Error('Review not found'));
    }

    // Verify ownership
    if (review.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to update this review'));
    }

    review = await Review.findByIdAndUpdate(
      req.params.id,
      { rating, comment },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: review
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private (Customer own review)
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      res.status(404);
      return next(new Error('Review not found'));
    }

    // Verify ownership
    if (review.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to delete this review'));
    }

    await Review.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addReview,
  getReviewsByMenuItem,
  updateReview,
  deleteReview
};
