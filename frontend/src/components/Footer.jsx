import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Footer.css';

const Footer = () => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && el.classList.add('in-view')),
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <footer className="footer" ref={ref}>
      <div className="footer-container">
        <div className="footer-section">
          <h3>About Tokri</h3>
          <p>Your smart shopping destination with recommendations, personalized experience, and seamless checkout.</p>
        </div>

        <div className="footer-section">
          <h3>Quick Links</h3>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/cart">Cart</Link></li>
            <li><Link to="/orders">My Orders</Link></li>
            <li><Link to="/profile">Profile</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h3>Customer Service</h3>
          <ul>
            <li><a href="mailto:support@tokri.example">Contact Us</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h3>Contact</h3>
          <p><i className="fas fa-envelope"></i> support@tokri.example</p>
          <p><i className="fas fa-phone"></i> 1800-123-4567</p>
          <p><i className="fas fa-map-marker-alt"></i> Bangalore, India</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Tokri. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
