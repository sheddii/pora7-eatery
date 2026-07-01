const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true
    },
    rating: {
      type: Number,
      required: [true, 'Please add a rating between 1 and 5'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot be more than 5']
    },
    comment: {
      type: String,
      required: [true, 'Please add a comment'],
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent user from submitting more than one review per menu item
reviewSchema.index({ user: 1, menuItem: 1 }, { unique: true });

// Static method to get avg rating and update MenuItem
reviewSchema.statics.calculateAverageRating = async function (menuItemId) {
  const stats = await this.aggregate([
    {
      $match: { menuItem: menuItemId }
    },
    {
      $group: {
        _id: '$menuItem',
        averageRating: { $avg: '$rating' },
        numReviews: { $sum: 1 }
      }
    }
  ]);

  try {
    if (stats.length > 0) {
      await mongoose.model('MenuItem').findByIdAndUpdate(menuItemId, {
        averageRating: Math.round(stats[0].averageRating * 10) / 10,
        numReviews: stats[0].numReviews
      });
    } else {
      await mongoose.model('MenuItem').findByIdAndUpdate(menuItemId, {
        averageRating: 0,
        numReviews: 0
      });
    }
  } catch (err) {
    console.error('Error recalculating average rating:', err);
  }
};

// Call calculateAverageRating after save
reviewSchema.post('save', async function () {
  await this.constructor.calculateAverageRating(this.menuItem);
});

// Call calculateAverageRating after findOneAndUpdate or findOneAndDelete
reviewSchema.post(/^findOneAnd/, async function (doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.menuItem);
  }
});

module.exports = mongoose.model('Review', reviewSchema);
