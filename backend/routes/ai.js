const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getRecommendationsForUser, searchWithAI, chatbotResponse, analyzeReviewSentiment, getTrendingProducts } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.get('/recommendations', protect, getRecommendationsForUser);
router.post('/search', body('query').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Search query is required (max 100 characters)'), validate, searchWithAI);
router.post('/chatbot', body('message').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Message is required (max 500 characters)'), validate, chatbotResponse);
router.post('/sentiment', body('text').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Text is required (max 2000 characters)'), validate, analyzeReviewSentiment);
router.get('/trending', getTrendingProducts);

module.exports = router;
