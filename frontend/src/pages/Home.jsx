import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSearchParams } from 'react-router-dom';
import HeroRing from '../components/HeroRing';
import ProductCard from '../components/ProductCard';
import { productAPI, aiAPI, categoryAPI } from '../services/api';
import '../styles/Home.css';

const Home = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const userId = user?._id;
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sort, setSort] = useState('');
  const [priceInput, setPriceInput] = useState({ min: '', max: '' });
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');

  useEffect(() => {
    categoryAPI.getCategories()
      .then((res) => setCategories(res.data))
      .catch((err) => console.error('Error fetching categories:', err));
  }, []);

  const keyword = searchParams.get('search') || '';

  // A new search starts again from page 1.
  useEffect(() => {
    setPage(1);
  }, [keyword]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await productAPI.getProducts({
          page,
          keyword: keyword || undefined,
          category: category || undefined,
          sort: sort || undefined,
          minPrice: priceRange.min || undefined,
          maxPrice: priceRange.max || undefined
        });
        if (cancelled) return;
        setProducts(res.data.products);
        setPages(res.data.pages);
      } catch (err) {
        if (cancelled) return;
        console.error('Error fetching products:', err);
        setError('Could not load products. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    // Ignore the response of an outdated request (e.g. the user typed a new search meanwhile).
    return () => {
      cancelled = true;
    };
  }, [keyword, category, page, sort, priceRange]);

  useEffect(() => {
    aiAPI.getTrending()
      .then((res) => setTrending(res.data))
      .catch((err) => console.error('Error fetching trending:', err));
  }, []);

  useEffect(() => {
    if (!userId) {
      setRecommendations([]);
      return;
    }
    aiAPI.getRecommendations()
      .then((res) => setRecommendations(res.data))
      .catch((err) => console.error('Error fetching recommendations:', err));
  }, [userId]);

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const pageProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 600], [0, 180]);
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);

  const handlePriceFilter = (e) => {
    e.preventDefault();
    setPage(1);
    setPriceRange(priceInput);
  };

  const categoryIcons = {
    electronics: 'fa-mobile-screen',
    fashion: 'fa-shirt',
    kitchen: 'fa-utensils',
    books: 'fa-book-open',
    sports: 'fa-basketball',
    beauty: 'fa-spa',
    toys: 'fa-gamepad',
  };
  const catIcon = (name = '') => {
    const key = Object.keys(categoryIcons).find((k) => name.toLowerCase().includes(k));
    return categoryIcons[key] || 'fa-basket-shopping';
  };
  const catGrads = [
    'linear-gradient(135deg, #6d28d9, #8b5cf6)',
    'linear-gradient(135deg, #c026d3, #f472b6)',
    'linear-gradient(135deg, #f59e0b, #f97316)',
    'linear-gradient(135deg, #0ea5e9, #6366f1)',
    'linear-gradient(135deg, #10b981, #34d399)',
    'linear-gradient(135deg, #ef4444, #f97316)',
    'linear-gradient(135deg, #6366f1, #a855f7)',
  ];

  return (
    <div className="home">
      <motion.div className="page-progress" style={{ scaleX: pageProgress }} />
      {/* Hero Banner */}
      {!keyword && (
        <div className="hero-banner" ref={heroRef}>
          <div className="hero-blob hero-blob-1"></div>
          <div className="hero-blob hero-blob-2"></div>
          <div className="hero-grid-overlay"></div>
          <motion.div className="hero-content" style={{ y: heroY, opacity: heroOpacity }}>
            <motion.span
              className="hero-tag"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              Free shipping above ₹500
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
            >
              Fill your <span className="hero-gradient-text">tokri</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
            >
              Electronics, fashion, kitchen, books and sports gear in one basket.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <button className="btn btn-primary hero-cta" onClick={() => document.getElementById('products').scrollIntoView({ behavior: 'smooth' })}>
                Shop Now <i className="fas fa-arrow-right"></i>
              </button>
            </motion.div>
          </motion.div>
          <HeroRing products={trending} />
          <div className="hero-float hero-float-1"><i className="fas fa-shopping-bag"></i></div>
          <div className="hero-float hero-float-2"><i className="fas fa-headphones"></i></div>
          <div className="hero-float hero-float-3"><i className="fas fa-mobile-alt"></i></div>
        </div>
      )}

      {/* Category showcase tiles */}
      {categories.length > 0 && !keyword && (
        <div className="section categories-showcase">
          <div className="container">
            <div className="section-header">
              <h2><i className="fas fa-compass"></i> Shop by Category</h2>
              <p>Tap a tile to explore</p>
            </div>
            <div className="category-tiles">
              {categories.slice(0, 7).map((c, i) => (
                <motion.button
                  key={c._id}
                  type="button"
                  className="category-tile"
                  style={{ background: catGrads[i % catGrads.length] }}
                  onClick={() => { setCategory(c._id); setPage(1); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }); }}
                  whileHover={{ y: -8, scale: 1.04, rotateX: 6, rotateY: -6 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ type: 'spring', stiffness: 220, damping: 18, delay: i * 0.05 }}
                >
                  <i className={`fas ${catIcon(c.name)}`}></i>
                  <span>{c.name}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Recommendations */}
      {recommendations.length > 0 && !keyword && (
        <div className="section recommendations">
          <div className="container">
            <div className="section-header">
              <h2><i className="fas fa-magic"></i> Recommended For You</h2>
              <p>Based on your browsing history</p>
            </div>
            <div className="products-grid">
              {recommendations.map((product, i) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: (i % 5) * 0.08 }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Trending Products */}
      {trending.length > 0 && !keyword && (
        <div className="section trending">
          <div className="container">
            <div className="section-header">
              <h2><i className="fas fa-fire"></i> Trending Now</h2>
            </div>
            <div className="products-grid">
              {trending.map((product, i) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: (i % 5) * 0.08 }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* All Products */}
      <div id="products" className="section products-section">
        <div className="container">
          <div className="section-header">
            <h2>{keyword ? `Search Results: "${keyword}"` : 'All Products'}</h2>
            <div className="filters">
              <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                <option value="">Sort By</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
              <form onSubmit={handlePriceFilter} className="price-filter">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={priceInput.min}
                  onChange={(e) => setPriceInput({ ...priceInput, min: e.target.value })}
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={priceInput.max}
                  onChange={(e) => setPriceInput({ ...priceInput, max: e.target.value })}
                />
                <button type="submit" className="btn btn-primary">Filter</button>
              </form>
            </div>
          </div>

          <div className="chips" role="group" aria-label="Categories">
            {[{ _id: '', name: 'All' }, ...categories].map((c) => (
              <button key={c._id} type="button" aria-pressed={category === c._id}
                onClick={() => { setCategory(c._id); setPage(1); }}>
                {c.name}
              </button>
            ))}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : (
            <>
              {!error && products.length === 0 && (
                <p className="no-products">No products found. Try a different search or filter.</p>
              )}
              <div className="products-grid">
                {products.map((product, i) => (
                  <motion.div
                    key={product._id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: Math.min(i, 11) * 0.06 }}
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </div>

              {pages > 1 && (
                <div className="pagination">
                  {[...Array(pages).keys()].map(x => (
                    <button
                      key={x + 1}
                      className={page === x + 1 ? 'active' : ''}
                      onClick={() => setPage(x + 1)}
                    >
                      {x + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;

