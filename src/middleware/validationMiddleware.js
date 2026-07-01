const { body, param, query, validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({ field: err.path, message: err.msg }))
    });
  }
  next();
};

const signupValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('role').optional().isIn(['customer', 'admin']).withMessage('Role must be either customer or admin'),
  validate
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate
];

const menuItemValidation = [
  body('name').trim().notEmpty().withMessage('Menu item name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category').optional().isIn(['food', 'drinks', 'dessert', 'other']).withMessage('Category must be food, drinks, dessert, or other'),
  body('available').optional().isBoolean().withMessage('Available must be a boolean'),
  validate
];

const orderValidation = [
  body('items').isArray({ min: 1 }).withMessage('Items must be an array and contain at least one item'),
  body('items.*.menuItemId').isMongoId().withMessage('Invalid menu item ID'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be an integer of at least 1'),
  validate
];

const orderStatusValidation = [
  body('status').isIn(['pending', 'preparing', 'delivered', 'cancelled']).withMessage('Status must be pending, preparing, delivered, or cancelled'),
  validate
];

const reviewValidation = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be an integer between 1 and 5'),
  body('comment').trim().notEmpty().withMessage('Comment is required'),
  validate
];

module.exports = {
  signupValidation,
  loginValidation,
  menuItemValidation,
  orderValidation,
  orderStatusValidation,
  reviewValidation
};
