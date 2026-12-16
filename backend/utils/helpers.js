const jwt = require('jsonwebtoken');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Escape user input before putting it inside a RegExp (prevents regex injection / ReDoS).
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Unbiased in-place shuffle (the old `sort(() => 0.5 - Math.random())` trick is biased).
const shuffle = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const analyzeSentiment = (text) => {
  const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'best', 'perfect', 'awesome', 'fantastic', 'happy', 'satisfied', 'recommend', 'beautiful', 'nice', 'quality'];
  const negativeWords = ['bad', 'terrible', 'worst', 'hate', 'awful', 'poor', 'disappointed', 'broken', 'defective', 'waste', 'useless', 'cheap', 'horrible'];

  const lowerText = String(text || '').toLowerCase();
  let score = 0;

  positiveWords.forEach((word) => {
    if (lowerText.includes(word)) score += 1;
  });

  negativeWords.forEach((word) => {
    if (lowerText.includes(word)) score -= 1;
  });

  if (score > 0) return { sentiment: 'positive', score };
  if (score < 0) return { sentiment: 'negative', score };
  return { sentiment: 'neutral', score: 0 };
};

module.exports = { generateToken, escapeRegex, shuffle, round2, analyzeSentiment };
