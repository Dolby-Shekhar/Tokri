const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { analyzeSentiment, escapeRegex, shuffle } = require('../utils/helpers');

const RECOMMENDATION_COUNT = 8;

const getRecommendationsForUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('browsingHistory.product', 'category');

  const viewed = user.browsingHistory.map((h) => h.product).filter(Boolean);
  const viewedIds = viewed.map((p) => p._id);

  // Rank categories by how often the user looked at them, then recommend unseen products from the top two.
  const counts = new Map();
  viewed.forEach((p) => {
    const key = p.category.toString();
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const topCategories = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => id);

  let recommended = [];
  if (topCategories.length) {
    recommended = await Product.find({
      isActive: true,
      category: { $in: topCategories },
      _id: { $nin: viewedIds },
    })
      .populate('category', 'name')
      .limit(RECOMMENDATION_COUNT);
  }

  // Top up with random products so the section is never empty (also covers brand-new users).
  if (recommended.length < RECOMMENDATION_COUNT) {
    const excluded = [...viewedIds, ...recommended.map((p) => p._id)];
    const pool = await Product.find({ isActive: true, _id: { $nin: excluded } })
      .populate('category', 'name')
      .limit(100);
    recommended = [...recommended, ...shuffle(pool).slice(0, RECOMMENDATION_COUNT - recommended.length)];
  }

  res.json(recommended);
});

const searchWithAI = asyncHandler(async (req, res) => {
  const { query } = req.body;
  const queryLower = query.toLowerCase();
  const rx = new RegExp(escapeRegex(query), 'i');

  const products = await Product.find({
    $or: [{ name: rx }, { description: rx }, { tags: rx }, { brand: rx }],
    isActive: true,
  })
    .populate('category', 'name')
    .limit(20)
    .lean();

  // Relevance ranking: name matches beat description matches beat tag matches.
  const ranked = products
    .map((product) => {
      let relevanceScore = 0;
      const nameLower = product.name.toLowerCase();

      if (nameLower.includes(queryLower)) relevanceScore += 10;
      if (nameLower.startsWith(queryLower)) relevanceScore += 5;
      if (product.description.toLowerCase().includes(queryLower)) relevanceScore += 3;
      if ((product.tags || []).some((tag) => tag.toLowerCase().includes(queryLower))) relevanceScore += 2;

      return { ...product, relevanceScore };
    })
    .sort((a, b) => b.relevanceScore - a.relevanceScore);

  res.json(ranked);
});

// Ordered rules; `\b` word boundaries stop "hi" from matching inside "shipping" or "this".
const CHATBOT_RULES = [
  [/\b(order|orders|track|tracking)\b/, 'You can track your orders in the "My Orders" section. Would you like me to guide you there?'],
  [/\b(return|returns|refund|refunds)\b/, 'Returns are accepted within 7 days of delivery. Please email support@tokri.example with your order number.'],
  [/\b(payment|payments|pay)\b/, 'We currently accept Cash on Delivery.'],
  [/\b(delivery|shipping|ship)\b/, 'Standard delivery takes 3-5 business days. Free shipping on orders above ₹500!'],
  [/\b(discount|discounts|offer|offers|sale|deal|deals)\b/, 'Check out our Deals section for the latest discounts and offers!'],
  [/\b(contact|support)\b/, 'You can reach our support team at support@tokri.example or call us at 1800-123-4567 (24/7).'],
  [/\b(hello|hi|hey)\b/, 'Hello! Welcome to Tokri. How can I assist you today?'],
  [/\b(recommend|recommendation|recommendations|suggest)\b/, 'I can recommend products based on your browsing history. Check the "Recommended for You" section on the homepage!'],
];

const chatbotResponse = asyncHandler(async (req, res) => {
  const lowerMsg = req.body.message.toLowerCase();
  const match = CHATBOT_RULES.find(([pattern]) => pattern.test(lowerMsg));
  const response = match
    ? match[1]
    : "I'm here to help! You can ask me about orders, payments, returns, delivery, or current offers.";

  res.json({ response, timestamp: new Date().toISOString() });
});

const analyzeReviewSentiment = asyncHandler(async (req, res) => {
  res.json(analyzeSentiment(req.body.text));
});

const getTrendingProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isActive: true })
    .sort({ rating: -1, numReviews: -1 })
    .limit(10)
    .populate('category', 'name');
  res.json(products);
});

module.exports = {
  getRecommendationsForUser,
  searchWithAI,
  chatbotResponse,
  analyzeReviewSentiment,
  getTrendingProducts,
};
