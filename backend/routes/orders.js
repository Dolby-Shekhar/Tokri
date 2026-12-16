const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { createOrder, getOrders, getOrderById, updateOrderStatus, getAllOrders, cancelMyOrder } = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/auth');
const { validate, idParam } = require('../middleware/validate');

const text = (path, label, max = 200) =>
  body(path).isString().trim().isLength({ min: 1, max }).withMessage(`${label} is required`);

router.post(
  '/',
  protect,
  [
    body('shippingAddress').isObject().withMessage('Shipping address is required'),
    text('shippingAddress.street', 'Street address'),
    text('shippingAddress.city', 'City', 100),
    text('shippingAddress.state', 'State', 100),
    body('shippingAddress.zipCode').isString().trim().matches(/^[1-9][0-9]{5}$/).withMessage('PIN code must be 6 digits'),
    body('paymentMethod').isIn(['cod']).withMessage('Invalid payment method'),
  ],
  validate,
  createOrder
);
router.get('/myorders', protect, getOrders);
router.get('/all', protect, adminOnly, getAllOrders);
router.get('/:id', protect, idParam(), validate, getOrderById);
router.put('/:id/cancel', protect, idParam(), validate, cancelMyOrder);
router.put(
  '/:id',
  protect,
  adminOnly,
  idParam(),
  [
    body('status').optional().isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid status'),
    body('isPaid').optional().isBoolean().withMessage('isPaid must be true or false').toBoolean(),
  ],
  validate,
  updateOrderStatus
);

module.exports = router;
