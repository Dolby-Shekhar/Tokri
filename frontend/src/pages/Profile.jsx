import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import '../styles/Checkout.css';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
    currentPassword: '',
    password: ''
  });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: { street: form.street, city: form.city, state: form.state, zipCode: form.zipCode }
      };
      if (form.password) payload.password = form.password;
      if (form.currentPassword) payload.currentPassword = form.currentPassword;
      await updateProfile(payload);
      setForm({ ...form, currentPassword: '', password: '' });
      setMessage({ type: 'success', text: 'Profile updated successfully' });
    } catch (error) {
      setMessage({ type: 'error', text: getErrorMessage(error, 'Failed to update profile') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="checkout-page">
      <div className="container" style={{ maxWidth: 640 }}>
        <h1>My Profile</h1>
        <div className="card">
          {message && (
            <div className={`alert alert-${message.type === 'success' ? 'success' : 'error'}`}>{message.text}</div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name</label>
              <input type="text" required minLength={2} maxLength={50} value={form.name} onChange={set('name')} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" required value={form.email} onChange={set('email')} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="tel" value={form.phone} onChange={set('phone')} />
            </div>
            <div className="form-group">
              <label>Street Address</label>
              <input type="text" value={form.street} onChange={set('street')} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>City</label>
                <input type="text" value={form.city} onChange={set('city')} />
              </div>
              <div className="form-group">
                <label>State</label>
                <input type="text" value={form.state} onChange={set('state')} />
              </div>
            </div>
            <div className="form-group">
              <label>PIN Code</label>
              <input type="text" pattern="([1-9][0-9]{5})?" title="6-digit PIN code" maxLength={6} value={form.zipCode} onChange={set('zipCode')} />
            </div>

            <h2 className="payment-title">Security</h2>
            <p>Enter your current password to change your email or password.</p>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} />
            </div>
            <div className="form-group">
              <label>New Password (leave blank to keep current)</label>
              <input type="password" autoComplete="new-password" minLength={8} maxLength={72} value={form.password} onChange={set('password')} />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
