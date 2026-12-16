import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { wishlistAPI } from '../services/api';
import { useAuth } from './AuthContext';

export const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      const res = await wishlistAPI.getWishlist();
      setWishlist(res.data);
    } catch (error) {
      console.error('Error fetching wishlist:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) {
      fetchWishlist();
    } else {
      setWishlist([]);
    }
  }, [userId, fetchWishlist]);

  const addToWishlist = useCallback(async (productId) => {
    try {
      const res = await wishlistAPI.addToWishlist(productId);
      setWishlist(res.data);
      return true;
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      return false;
    }
  }, []);

  const removeFromWishlist = useCallback(async (productId) => {
    try {
      const res = await wishlistAPI.removeFromWishlist(productId);
      setWishlist(res.data);
      return true;
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      return false;
    }
  }, []);

  const isInWishlist = useCallback(
    (productId) => wishlist.some(item => item._id === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (productId) => (isInWishlist(productId) ? removeFromWishlist(productId) : addToWishlist(productId)),
    [isInWishlist, removeFromWishlist, addToWishlist]
  );

  const value = useMemo(
    () => ({ wishlist, loading, addToWishlist, removeFromWishlist, isInWishlist, toggleWishlist, fetchWishlist }),
    [wishlist, loading, addToWishlist, removeFromWishlist, isInWishlist, toggleWishlist, fetchWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
