import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const TabBar = () => {
  const { user } = useAuth();
  const { cartCount } = useCart();
  const tabs = [
    ['/', 'home', 'Home'],
    ['/wishlist', 'heart', 'Wishlist'],
    ['/cart', 'shopping-cart', cartCount ? `Cart (${cartCount})` : 'Cart'],
    user ? ['/profile', 'user', 'Account'] : ['/login', 'user', 'Log in'],
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map(([to, icon, label]) => (
        <NavLink key={label} to={to} end>
          <i className={`fas fa-${icon}`}></i>
          {label}
        </NavLink>
      ))}
    </nav>
  );
};

export default TabBar;
