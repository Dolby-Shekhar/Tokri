import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api';
import '../styles/Auth.css';

// Without a token in the link this asks for an email; with one it sets the new password.
const ResetPassword = () => {
  const token = useLocation().hash.slice(1);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = token
        ? await api.post('/auth/reset-password', { token, password: value })
        : await api.post('/auth/forgot-password', { email: value });
      setMessage(res.data.message);
    } catch (err) {
      setMessage(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-box">
          <div className="auth-header"><h2>{token ? 'Choose a new password' : 'Reset your password'}</h2></div>
          {message && <p role="status">{message}</p>}
          <form onSubmit={submit}>
            <div className="form-group">
              <label htmlFor="reset">{token ? 'New password' : 'Email'}</label>
              <input id="reset" required type={token ? 'password' : 'email'} minLength={token ? 8 : undefined} maxLength={token ? 72 : 254}
                value={value} onChange={(e) => setValue(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-block" disabled={busy}>{token ? 'Save password' : 'Send reset link'}</button>
          </form>
          <div className="auth-footer"><p><Link to="/login">Back to sign in</Link></p></div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
