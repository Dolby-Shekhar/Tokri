const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');

// Keeps cart prices in sync with the catalogue and drops products that were deleted/deactivated,
// so the cart total always matches what checkout will charge.
const syncCart = async (cart) => {
  if (!cart.items.length) return cart;

  const products = await Product.find({
    _id: { $in: cart.items.map((i) => i.product) },
    isActive: true,
  }).select('price');
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  let changed = false;
  cart.items = cart.items.filter((item) => {
    const product = byId.get(item.product.toString());
    if (!product) {
      changed = true;
      return false;
    }
    if (item.price !== product.price) {
      item.price = product.price;
      changed = true;
    }
    return true;
  });

  if (changed) await cart.save();
  return cart;
};

const sendCart = async (res, userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  res.json(cart || { items: [], totalAmount: 0 });
};

const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) await syncCart(cart);
  await sendCart(res, req.user._id);
});

const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const quantity = req.body.quantity === undefined ? 1 : req.body.quantity;

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw httpError(404, 'Product not found');

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = new Cart({ user: req.user._id, items: [] });

  const existing = cart.items.find((item) => item.product.toString() === productId);
  const newQuantity = (existing ? existing.quantity : 0) + quantity;

  if (newQuantity > product.stock) {
    throw httpError(400, product.stock > 0 ? `Only ${product.stock} in stock` : 'Out of stock');
  }

  if (existing) {
    existing.quantity = newQuantity;
    existing.price = product.price;
  } else {
    cart.items.push({ product: productId, quantity, price: product.price });
  }

  await cart.save();
  await sendCart(res, req.user._id);
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw httpError(404, 'Cart not found');

  const index = cart.items.findIndex((item) => item.product.toString() === req.params.id);
  if (index === -1) throw httpError(404, 'Item not found in cart');

  if (quantity <= 0) {
    cart.items.splice(index, 1);
  } else {
    const product = await Product.findById(req.params.id).select('stock');
    if (!product || quantity > product.stock) {
      throw httpError(400, product ? `Only ${product.stock} in stock` : 'Product no longer available');
    }
    cart.items[index].quantity = quantity;
  }

  await cart.save();
  await sendCart(res, req.user._id);
});

const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw httpError(404, 'Cart not found');

  cart.items = cart.items.filter((item) => item.product.toString() !== req.params.id);
  await cart.save();
  await sendCart(res, req.user._id);
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
  res.json({ message: 'Cart cleared' });
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
