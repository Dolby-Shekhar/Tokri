import React, { useContext, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WishlistContext } from '../context/WishlistContext';
import '../styles/ProductCard.css';

const ProductCard = ({ product }) => {
  const { isInWishlist, toggleWishlist } = useContext(WishlistContext);
  const { user } = useAuth();
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, on: false });
  const [justWishlisted, setJustWishlisted] = useState(false);
  const inWishlist = isInWishlist(product._id);
  const discount = product.discount || (product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0);

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    toggleWishlist(product._id);
    setJustWishlisted(true);
    setTimeout(() => setJustWishlisted(false), 600);
  };

  // 3D tilt that follows the mouse across the card
  const handleMouseMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 12 });
    setGlare({ x: (px + 0.5) * 100, y: (py + 0.5) * 100, on: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setGlare((g) => ({ ...g, on: false }));
  };

  return (
    <div
      ref={cardRef}
      className="product-card card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${tilt.rx || tilt.ry ? -10 : 0}px) scale(${tilt.rx || tilt.ry ? 1.02 : 1})`
      }}
    >
      <div
        className="card-glare"
        style={{
          background: glare.on
            ? `radial-gradient(420px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.35), transparent 65%)`
            : 'none'
        }}
      />
      <Link to={`/product/${product._id}`}>
        <div className="product-image">
          <img
            src={product.images?.[0] || 'https://placehold.co/400x400/6366f1/ffffff?text=Product'}
            alt={product.name}
            loading="lazy"
            onError={(e) => { e.target.src = 'https://placehold.co/400x400/6366f1/ffffff?text=Product'; }}
          />
          {discount > 0 && (
            <span className="discount-badge">-{discount}%</span>
          )}
          <button
            className={`wishlist-btn ${inWishlist ? 'active' : ''} ${justWishlisted ? 'pulse' : ''}`}
            onClick={handleWishlistClick}
            title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <i className={`${inWishlist ? 'fas' : 'far'} fa-heart`}></i>
          </button>
          <span className="view-hint">View <i className="fas fa-arrow-right"></i></span>
        </div>

        <div className="product-info">
          <p className="product-brand">{product.brand}</p>
          <h3 className="product-name">{product.name}</h3>

          <div className="product-rating">
            <span className="rating-badge">
              {(product.rating || 0).toFixed(1)} <i className="fas fa-star"></i>
            </span>
            <span className="rating-count">({product.numReviews})</span>
          </div>

          <div className="product-price">
            <span className="current-price">₹{product.price.toLocaleString()}</span>
            {product.originalPrice > product.price && (
              <span className="original-price">₹{product.originalPrice.toLocaleString()}</span>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ProductCard;
