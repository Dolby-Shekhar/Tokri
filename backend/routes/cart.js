const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getCart, addToCart, updateCartItem, removeFromCart, clearCart } = require('../controllers/cartController');
const { protect } = require('../middleware/auth');
const { validate, idParam } = require('../middleware/validate');

router.get('/', protect, getCart);
router.post(
  '/add',
  protect,
  [
    body('productId').isMongoId().withMessage('Invalid product'),
    body('quantity').optional().isInt({ min: 1, max: 100 }).withMessage('Quantity must be a whole number between 1 and 100').toInt(),
  ],
  validate,
  addToCart
);
router.put(
  '/:id',
  protect,
  idParam(),
  body('quantity').isInt({ min: 0, max: 100 }).withMessage('Quantity must be a whole number between 0 and 100').toInt(),
  validate,
  updateCartItem
);
router.delete('/:id', protect, idParam(), validate, removeFromCart);
router.delete('/', protect, clearCart);

module.exports = router;
