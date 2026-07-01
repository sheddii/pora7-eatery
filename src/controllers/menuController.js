const fs = require('fs');
const path = require('path');
const MenuItem = require('../models/MenuItem');
const Review = require('../models/Review');

// @desc    Get all menu items
// @route   GET /api/menu
// @access  Public
const getMenuItems = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Search by name
    if (req.query.search) {
      query.name = { $regex: req.query.search, $options: 'i' };
    }

    // Filter by category
    if (req.query.category) {
      query.category = req.query.category;
    }

    const total = await MenuItem.countDocuments(query);
    const menuItems = await MenuItem.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: menuItems.length,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      },
      data: menuItems
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create menu item
// @route   POST /api/menu
// @access  Private/Admin
const createMenuItem = async (req, res, next) => {
  try {
    const { name, description, price, category, available } = req.body;

    let image = '';
    if (req.file) {
      image = `/uploads/${req.file.filename}`;
    }

    const menuItem = await MenuItem.create({
      name,
      description,
      price,
      category,
      available: available === undefined ? true : available,
      image
    });

    res.status(201).json({
      success: true,
      data: menuItem
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update menu item
// @route   PUT /api/menu/:id
// @access  Private/Admin
const updateMenuItem = async (req, res, next) => {
  try {
    const { name, description, price, category, available } = req.body;
    let menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      res.status(404);
      return next(new Error('Menu item not found'));
    }

    let image = menuItem.image;
    if (req.file) {
      // Delete old image if it exists
      if (menuItem.image) {
        const oldImagePath = path.join(__dirname, '../..', menuItem.image);
        if (fs.existsSync(oldImagePath)) {
          try {
            fs.unlinkSync(oldImagePath);
          } catch (err) {
            console.error('Error deleting old image:', err.message);
          }
        }
      }
      image = `/uploads/${req.file.filename}`;
    }

    menuItem = await MenuItem.findByIdAndUpdate(
      req.params.id,
      {
        name: name || menuItem.name,
        description: description || menuItem.description,
        price: price || menuItem.price,
        category: category || menuItem.category,
        available: available !== undefined ? available : menuItem.available,
        image
      },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: menuItem
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete menu item
// @route   DELETE /api/menu/:id
// @access  Private/Admin
const deleteMenuItem = async (req, res, next) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);

    if (!menuItem) {
      res.status(404);
      return next(new Error('Menu item not found'));
    }

    // Delete image file if exists
    if (menuItem.image) {
      const imagePath = path.join(__dirname, '../..', menuItem.image);
      if (fs.existsSync(imagePath)) {
        try {
          fs.unlinkSync(imagePath);
        } catch (err) {
          console.error('Error deleting image:', err.message);
        }
      }
    }

    // Delete associated reviews
    await Review.deleteMany({ menuItem: menuItem._id });

    // Delete the menu item
    await MenuItem.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Menu item deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
};
