import toast from '../toast';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderAPI, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import '../styles/Checkout.css';

const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, cartTotal, fetchCart } = useCart();
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    paymentMethod: 'cod'
  });

  const shipping = cartTotal > 500 ? 0 : 40;
  const tax = Math.round(cartTotal * 0.18 * 100) / 100;
  const total = cartTotal + shipping + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { street, city, state, zipCode, paymentMethod } = formData;
      await orderAPI.createOrder({
        shippingAddress: { street, city, state, zipCode },
        paymentMethod
      });
      // The server empties the cart when the order is created; just reload it.
      await fetchCart();
      toast('Order placed successfully!');
      navigate('/orders');
    } catch (error) {
      toast(getErrorMessage(error, 'Failed to place order'), 'error');
      // Stock/prices may have changed: show the customer the current cart.
      fetchCart();
    } finally {
      setLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="checkout-page container">
        <div className="empty-checkout">
          <i className="fas fa-shopping-bag"></i>
          <h2>Your cart is empty</h2>
          <p>Add items to your cart before checkout</p>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <h1>Checkout</h1>

        <div className="checkout-grid">
          <div className="checkout-form">
            <div className="card">
              <h2>Shipping Address</h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Street Address</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter street address"
                    value={formData.street}
                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>City</label>
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>PIN Code</label>
                  <input
                    type="text"
                    required
                    placeholder="6-digit PIN Code"
                    pattern="[1-9][0-9]{5}"
                    title="Enter a valid 6-digit PIN code"
                    maxLength={6}
                    inputMode="numeric"
                    value={formData.zipCode}
                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                  />
                </div>

                <h2 className="payment-title">Payment Method</h2>
                <div className="payment-methods">
                  {[
                    { id: 'cod', label: 'Cash on Delivery', icon: 'fa-money-bill-wave' },
                  ].map(method => (
                    <label key={method.id} className={`payment-option ${formData.paymentMethod === method.id ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={formData.paymentMethod === method.id}
                        onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                      />
                      <i className={`fas ${method.icon}`}></i>
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>

                <button type="submit" className="btn btn-accent btn-block" disabled={loading}>
                  {loading ? 'Processing...' : `Place Order - ₹${total.toLocaleString()}`}
                </button>
              </form>
            </div>
          </div>

          <div className="order-summary">
            <div className="card">
              <h2>Order Summary</h2>
              
              <div className="order-items">
                {cartItems.map(item => (
                  <div key={item._id} className="order-item">
                    <img src={item.product?.images?.[0]} alt={item.product?.name} onError={(e) => { e.target.src = 'https://placehold.co/400x400/2874f0/ffffff?text=Product'; }} />
                    <div className="order-item-details">
                      <p>{item.product?.name}</p>
                      <span>Qty: {item.quantity}</span>
                    </div>
                    <span className="order-item-price">₹{(item.price * item.quantity).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>₹{cartTotal.toLocaleString()}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
              </div>
              <div className="summary-row">
                <span>Tax</span>
                <span>₹{tax.toLocaleString()}</span>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;

