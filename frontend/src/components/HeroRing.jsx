import React from 'react';
import { Link } from 'react-router-dom';

// A slowly rotating 3D ring of products; it pauses on hover or keyboard focus.
const HeroRing = ({ products }) => {
  const items = products.filter((p) => p.images?.[0]).slice(0, 7);
  if (items.length < 3) return null;
  return (
    <div className="ring-stage">
      <div className="ring">
        {items.map((p, i) => (
          <Link key={p._id} to={`/product/${p._id}`} aria-label={p.name} title={p.name}
            style={{ transform: `rotateY(${(360 / items.length) * i}deg) translateZ(165px)` }}>
            <img src={p.images[0]} alt="" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default HeroRing;
