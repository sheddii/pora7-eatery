const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a menu item name'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
      trim: true
    },
    price: {
      type: Number,
      required: [true, 'Please add a price']
    },
    category: {
      type: String,
      required: [true, 'Please add a category'],
      enum: ['food', 'drinks', 'dessert', 'other'],
      default: 'other'
    },
    image: {
      type: String,
      default: ''
    },
    available: {
      type: Boolean,
      default: true
    },
    averageRating: {
      type: Number,
      default: 0
    },
    numReviews: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);
