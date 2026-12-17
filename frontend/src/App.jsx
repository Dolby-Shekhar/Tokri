import React from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Chatbot from './components/Chatbot';
import TabBar from './components/TabBar';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Wishlist from './pages/Wishlist';
import AdminDashboard from './pages/AdminDashboard';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import { useAuth } from './context/AuthContext';

const PrivateRoute = ({ children }) => {
  const location = useLocation();
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
};

const AdminRoute = ({ children }) => {
  const { isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }
  return isAdmin ? children : <Navigate to="/" replace />;
};

const AnimatedRoute = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -16 }}
    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
);

const App = () => {
  const location = useLocation();
  return (
    <div className="app">
      <Navbar />
      <main>
        <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<AnimatedRoute><Home /></AnimatedRoute>} />
          <Route path="/login" element={<AnimatedRoute><Login /></AnimatedRoute>} />
          <Route path="/reset-password" element={<AnimatedRoute><ResetPassword /></AnimatedRoute>} />
          <Route path="/register" element={<AnimatedRoute><Register /></AnimatedRoute>} />
          <Route path="/product/:id" element={<AnimatedRoute><ProductDetails /></AnimatedRoute>} />
          <Route path="/cart" element={<AnimatedRoute><Cart /></AnimatedRoute>} />
          <Route
            path="/wishlist"
            element={
              <AnimatedRoute>
                <PrivateRoute>
                  <Wishlist />
                </PrivateRoute>
              </AnimatedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <AnimatedRoute>
                <PrivateRoute>
                  <Checkout />
                </PrivateRoute>
              </AnimatedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <AnimatedRoute>
                <PrivateRoute>
                  <Orders />
                </PrivateRoute>
              </AnimatedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <AnimatedRoute>
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              </AnimatedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AnimatedRoute>
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              </AnimatedRoute>
            }
          />
          <Route
            path="*"
            element={
              <AnimatedRoute>
                <div className="container" style={{ textAlign: 'center', padding: '80px 16px' }}>
                  <motion.h1
                    initial={{ scale: 0.6, rotate: -8, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 180, damping: 14 }}
                    style={{ fontSize: 96, fontWeight: 800 }}
                  >404</motion.h1>
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
                    We couldn't find that page.
                  </motion.p>
                  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: 16 }}>Back to Home</Link>
                  </motion.div>
                </div>
              </AnimatedRoute>
            }
          />
        </Routes>
        </AnimatePresence>
      </main>
      <Chatbot />
      <ScrollToTop />
      <TabBar />
      <Footer />
    </div>
  );
};

export default App;

