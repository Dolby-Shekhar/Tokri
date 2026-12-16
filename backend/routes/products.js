const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getProducts, getProductById, createProduct, updateProduct, deleteProduct, createReview } = require('../controllers/productController');
const { protect, optionalAuth, adminOnly } = require('../middleware/auth');
const { validate, idParam } = require('../middleware/validate');

const url = { protocols: ['http', 'https'], require_protocol: true };

// `required` = creating a product (every core field needed); otherwise every field is optional (update).
const productRules = (required) => {
  const f = (name) => (required ? body(name) : body(name).optional());
  return [
    f('name').isString().trim().isLength({ min: 2, max: 200 }).withMessage('Name must be 2-200 characters long'),
    f('description').isString().trim().isLength({ min: 1, max: 5000 }).withMessage('Description is required (max 5000 characters)'),
    f('price').isFloat({ min: 0, max: 10000000 }).withMessage('Price must be a positive number').toFloat(),
    f('category').isMongoId().withMessage('A valid category is required'),
    f('stock').isInt({ min: 0, max: 1000000 }).withMessage('Stock must be a whole number, 0 or more').toInt(),
    body('originalPrice').optional().isFloat({ min: 0, max: 10000000 }).withMessage('Original price must be a positive number').toFloat(),
    body('brand').optional().isString().trim().isLength({ max: 100 }),
    body('subcategory').optional().isString().trim().isLength({ max: 100 }),
    body('isActive').optional().isBoolean().toBoolean(),
    body('images').optional().isArray({ max: 10 }).withMessage('images must be a list (max 10)'),
    body('images.*').isString().isURL(url).withMessage('Image must be a valid http(s) URL'),
    body('tags').optional().isArray({ max: 30 }),
    body('tags.*').isString().trim().isLength({ max: 50 }),
    body('features').optional().isArray({ max: 30 }),
    body('features.*').isString().trim().isLength({ max: 200 }),
    body('specifications').optional().isObject(),
  ];
};

router.get('/', getProducts);
router.get('/:id', idParam(), validate, optionalAuth, getProductById);
router.post('/', protect, adminOnly, productRules(true), validate, createProduct);
router.put('/:id', protect, adminOnly, idParam(), productRules(false), validate, updateProduct);
router.delete('/:id', protect, adminOnly, idParam(), validate, deleteProduct);
router.post(
  '/:id/reviews',
  protect,
  idParam(),
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5').toInt(),
    body('title').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Title is required (max 100 characters)'),
    body('comment').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Review is required (max 2000 characters)'),
  ],
  validate,
  createReview
);

module.exports = router;
