const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getWishlist, addToWishlist, removeFromWishlist, clearWishlist } = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');
const { validate, idParam } = require('../middleware/validate');

router.get('/', protect, getWishlist);
router.post('/add', protect, body('productId').isMongoId().withMessage('Invalid product'), validate, addToWishlist);
router.delete('/:id', protect, idParam(), validate, removeFromWishlist);
router.delete('/', protect, clearWishlist);

module.exports = router;
