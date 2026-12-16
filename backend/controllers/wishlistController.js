const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

const sendWishlist = async (res, userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate('products');
  // Skip products that were deleted since they were wishlisted.
  res.json(wishlist ? wishlist.products.filter(Boolean) : []);
};

const getWishlist = asyncHandler(async (req, res) => {
  await sendWishlist(res, req.user._id);
});

const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw httpError(404, 'Product not found');

  // Atomic upsert + $addToSet: no duplicates and no race between two concurrent requests.
  await Wishlist.updateOne(
    { user: req.user._id },
    { $addToSet: { products: productId } },
    { upsert: true }
  );
  await sendWishlist(res, req.user._id);
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.id } });
  await sendWishlist(res, req.user._id);
});

const clearWishlist = asyncHandler(async (req, res) => {
  await Wishlist.updateOne({ user: req.user._id }, { $set: { products: [] } });
  res.json([]);
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist, clearWishlist };
