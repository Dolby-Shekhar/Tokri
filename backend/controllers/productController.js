const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { analyzeSentiment, escapeRegex, round2 } = require('../utils/helpers');

const isId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

const getProducts = asyncHandler(async (req, res) => {
  const { keyword, category, minPrice, maxPrice, sort } = req.query;

  const pageSize = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  const filter = { isActive: true };

  if (typeof keyword === 'string' && keyword.trim()) {
    const rx = new RegExp(escapeRegex(keyword.trim().slice(0, 100)), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { tags: rx }, { brand: rx }];
  }

  if (category !== undefined) {
    if (!isId(category)) throw httpError(400, 'Invalid category');
    filter.category = category;
  }

  const price = {};
  const min = Number(minPrice);
  const max = Number(maxPrice);
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(min) && min >= 0) price.$gte = min;
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(max) && max >= 0) price.$lte = max;
  if (Object.keys(price).length) filter.price = price;

  const sortOptions = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
  };
  const sortOption = { ...(sortOptions[sort] || { createdAt: -1 }), _id: 1 };

  const [count, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .populate('category', 'name')
      .sort(sortOption)
      .limit(pageSize)
      .skip(pageSize * (page - 1)),
  ]);

  res.json({ products, page, pages: Math.ceil(count / pageSize), count });
});

const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name')
    .populate({ path: 'reviews', populate: { path: 'user', select: 'name' } });

  if (!product || (!product.isActive && !(req.user && req.user.role === 'admin'))) {
    throw httpError(404, 'Product not found');
  }

  // Feed the "Recommended for you" section: remember what logged-in users look at (last 50).
  if (req.user) {
    try {
      await User.updateOne({ _id: req.user._id }, { $pull: { browsingHistory: { product: product._id } } });
      await User.updateOne(
        { _id: req.user._id },
        { $push: { browsingHistory: { $each: [{ product: product._id, viewedAt: new Date() }], $slice: -50 } } }
      );
    } catch (err) {
      console.error('Could not record browsing history:', err.message);
    }
  }

  res.json(product);
});

// Only these fields can be set through the API (stops mass-assignment of seller, rating, reviews...).
const PRODUCT_FIELDS = [
  'name', 'description', 'price', 'originalPrice', 'images', 'category', 'subcategory',
  'brand', 'stock', 'tags', 'features', 'specifications', 'isActive',
];

const pickProductFields = (body) => {
  const data = {};
  PRODUCT_FIELDS.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });
  return data;
};

const calcDiscount = (price, originalPrice) =>
  originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

const createProduct = asyncHandler(async (req, res) => {
  const data = pickProductFields(req.body);
  data.discount = calcDiscount(data.price, data.originalPrice);

  const product = await Product.create({ ...data, seller: req.user._id });
  res.status(201).json(product);
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');

  product.set(pickProductFields(req.body));
  product.discount = calcDiscount(product.price, product.originalPrice);

  res.json(await product.save());
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');

  await product.deleteOne();
  res.json({ message: 'Product removed' });
});

const createReview = asyncHandler(async (req, res) => {
  const { rating, comment, title } = req.body;

  const product = await Product.findById(req.params.id);
  if (!product) throw httpError(404, 'Product not found');

  const alreadyReviewed = await Review.findOne({ user: req.user._id, product: req.params.id });
  if (alreadyReviewed) throw httpError(400, 'Product already reviewed');

  const bought = await Order.exists({ user: req.user._id, status: 'delivered', 'orderItems.product': product._id });
  if (!bought) throw httpError(403, 'You can review a product after it has been delivered to you');

  const sentimentData = analyzeSentiment(comment);

  const review = await Review.create({
    user: req.user._id,
    product: req.params.id,
    rating,
    comment,
    title,
    sentiment: sentimentData.sentiment,
    sentimentScore: sentimentData.score,
  });

  const allReviews = await Review.find({ product: req.params.id }).select('rating');
  product.reviews.push(review._id);
  product.numReviews = allReviews.length;
  product.rating = round2(allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length);
  await product.save();

  res.status(201).json({ message: 'Review added', review });
});

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct, createReview };
