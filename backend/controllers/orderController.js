const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { round2 } = require('../utils/helpers');

const returnStock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));

const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) throw httpError(400, 'Your cart is empty');

  // Prices, names and stock always come from the database, never from the client or a stale cart.
  const products = await Product.find({
    _id: { $in: cart.items.map((i) => i.product) },
    isActive: true,
  });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const orderItems = cart.items.map((item) => {
    const product = byId.get(item.product.toString());
    if (!product) throw httpError(400, 'An item in your cart is no longer available. Please remove it and try again.');
    if (product.stock < item.quantity) {
      throw httpError(400, `Only ${product.stock} of "${product.name}" left in stock`);
    }
    return {
      product: product._id,
      name: product.name,
      image: product.images[0],
      price: product.price,
      quantity: item.quantity,
    };
  });

  const itemsPrice = round2(orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const shippingPrice = itemsPrice > 500 ? 0 : 40;
  const taxPrice = round2(itemsPrice * 0.18);
  const totalPrice = round2(itemsPrice + shippingPrice + taxPrice);

  // Reserve stock atomically (the condition guards against overselling when two people buy the
  // last unit at the same time). Roll back everything reserved so far if anything fails.
  // Claim the cart before doing anything else, so a double-click or parallel request cannot
  // turn the same cart into two orders.
  const claim = await Cart.updateOne(
    { _id: cart._id, updatedAt: cart.updatedAt },
    { $set: { items: [], totalAmount: 0 } }
  );
  if (claim.modifiedCount !== 1) throw httpError(409, 'Your cart changed. Please review it and try again.');

  const reserved = [];
  try {
    for (const item of orderItems) {
      const result = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (result.modifiedCount !== 1) throw httpError(409, `"${item.name}" just went out of stock`);
      reserved.push(item);
    }

    const order = await Order.create({
      user: req.user._id,
      orderItems,
      shippingAddress: {
        street: shippingAddress.street,
        city: shippingAddress.city,
        state: shippingAddress.state,
        zipCode: shippingAddress.zipCode,
      },
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
    });

    res.status(201).json(order);
  } catch (err) {
    await returnStock(reserved);
    // Give the customer their cart back (unless they have already started a new one).
    await Cart.updateOne(
      { _id: cart._id, items: { $size: 0 } },
      { $set: { items: cart.items, totalAmount: cart.totalAmount } }
    );
    throw err;
  }
});

const getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate('orderItems.product', 'name images')
    .sort({ createdAt: -1 });
  res.json(orders);
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');

  const isOwner = order && order.user && order.user._id.equals(req.user._id);
  if (!order || !(isOwner || req.user.role === 'admin')) {
    throw httpError(404, 'Order not found');
  }
  res.json(order);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw httpError(404, 'Order not found');

  const { status, isPaid } = req.body;

  if (status && status !== order.status) {
    if (order.status === 'cancelled') throw httpError(400, 'Cancelled orders cannot be reopened');
    if (order.status === 'delivered') throw httpError(400, 'The status of a delivered order cannot be changed');

    const changes = { status };
    if (status === 'delivered') {
      changes.isDelivered = true;
      changes.deliveredAt = new Date();
    }
    if (typeof isPaid === 'boolean') {
      changes.isPaid = isPaid;
      changes.paidAt = isPaid ? new Date() : null;
    }

    // Matching on the old status means only one of two parallel requests can win, so
    // cancelling can never return the same stock twice.
    const updated = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: changes },
      { returnDocument: 'after', runValidators: true }
    );
    if (!updated) throw httpError(409, 'This order was just updated. Please refresh and try again.');

    if (status === 'cancelled') await returnStock(updated.orderItems);
    return res.json(updated);
  }

  if (typeof isPaid === 'boolean' && isPaid !== order.isPaid) {
    order.isPaid = isPaid;
    order.paidAt = isPaid ? new Date() : undefined;
  }
  res.json(await order.save());
});

const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .limit(500);
  res.json(orders);
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  // One conditional update: only the owner, only before shipping, and only once.
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: { $in: ['pending', 'processing'] } },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'after' }
  );
  if (!order) throw httpError(400, 'This order can no longer be cancelled');
  await returnStock(order.orderItems);
  res.json(order);
});

module.exports = { cancelMyOrder, createOrder, getOrders, getOrderById, updateOrderStatus, getAllOrders };
