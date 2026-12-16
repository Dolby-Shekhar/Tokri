import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { cartAPI, getErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const { user } = useAuth();
  const userId = user?._id;

  const applyCart = useCallback((data) => {
    setCartItems(data.items || []);
    setCartTotal(data.totalAmount || 0);
  }, []);

  const fetchCart = useCallback(async () => {
    try {
      const res = await cartAPI.getCart();
      applyCart(res.data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  }, [applyCart]);

  useEffect(() => {
    if (userId) {
      fetchCart();
    } else {
      setCartItems([]);
      setCartTotal(0);
    }
  }, [userId, fetchCart]);

  // Each cart action resolves to { success, message } so screens can show the server's reason
  // (e.g. "Only 3 in stock") instead of failing silently.
  const run = useCallback(async (request, failureMessage) => {
    try {
      const res = await request();
      if (res?.data) applyCart(res.data);
      return { success: true };
    } catch (error) {
      console.error(failureMessage, error);
      return { success: false, message: getErrorMessage(error, failureMessage) };
    }
  }, [applyCart]);

  const addToCart = useCallback(
    (productId, quantity = 1) => run(() => cartAPI.addToCart({ productId, quantity }), 'Could not add to cart'),
    [run]
  );

  const updateQuantity = useCallback(
    (productId, quantity) => run(() => cartAPI.updateCartItem(productId, { quantity }), 'Could not update cart'),
    [run]
  );

  const removeFromCart = useCallback(
    (productId) => run(() => cartAPI.removeFromCart(productId), 'Could not remove item'),
    [run]
  );

  const clearCart = useCallback(async () => {
    try {
      await cartAPI.clearCart();
      setCartItems([]);
      setCartTotal(0);
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  }, []);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const value = useMemo(
    () => ({ cartItems, cartTotal, cartCount, addToCart, updateQuantity, removeFromCart, clearCart, fetchCart }),
    [cartItems, cartTotal, cartCount, addToCart, updateQuantity, removeFromCart, clearCart, fetchCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
