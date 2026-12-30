import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, PawPrint, ShieldAlert, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import GoogleSignInButton from '../components/GoogleSignInButton';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.phone.trim() && form.phone.replace(/\D/g, '').length < 10) {
      next.phone = 'Enter a valid 10-digit phone number or leave blank.';
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await register({
      name: form.name,
      email: form.email,
      password: form.password,
      phone: form.phone,
    });

    if (!result.ok) {
      setErrors({ email: result.error });
      return;
    }

    showToast(
      `Welcome to PawMart, ${result.user.name.split(' ')[0]}!${result.live ? ' (Saved to PostgreSQL)' : ''}`
    );
    navigate('/account');
  };

  return (
    <div className="container auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            className="brand-icon"
            style={{ width: 54, height: 54, margin: '0 auto 14px', borderRadius: 18 }}
          >
            <PawPrint size={28} strokeWidth={2.5} />
          </div>
          <h1 style={{ fontSize: '1.9rem' }}>Join the PawMart Pack</h1>
          <p className="text-secondary mt-1">
            Create your free account for faster checkout, order tracking, and wishlists.
          </p>
        </div>

        <div className="demo-notice info">
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Secure Account Creation:</strong> When the Spring Boot backend is running, your account is saved in PostgreSQL with BCrypt-hashed passwords and JWT authentication.
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name *</label>
            <input
              id="reg-name"
              type="text"
              className={`form-input${errors.name ? ' error' : ''}`}
              value={form.name}
              onChange={updateField('name')}
              placeholder="Ananya Sharma"
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address *</label>
            <input
              id="reg-email"
              type="email"
              className={`form-input${errors.email ? ' error' : ''}`}
              value={form.email}
              onChange={updateField('email')}
              placeholder="ananya@example.com"
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Phone Number (Optional)</label>
            <input
              id="reg-phone"
              type="tel"
              className={`form-input${errors.phone ? ' error' : ''}`}
              value={form.phone}
              onChange={updateField('phone')}
              placeholder="+91 98765 43210"
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password *</label>
            <div className="input-with-icon">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                className={`form-input${errors.password ? ' error' : ''}`}
                value={form.password}
                onChange={updateField('password')}
                placeholder="Minimum 6 characters"
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password *</label>
            <div className="input-with-icon">
              <input
                id="reg-confirm"
                type={showConfirm ? 'text' : 'password'}
                className={`form-input${errors.confirmPassword ? ' error' : ''}`}
                value={form.confirmPassword}
                onChange={updateField('confirmPassword')}
                placeholder="Re-enter your password"
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-full">
            <UserPlus size={18} /> Create Account
          </button>
        </form>

        <div className="auth-divider">OR</div>
        <GoogleSignInButton label="Continue with Google" />

        <p style={{ textAlign: 'center', marginTop: 22, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--coral)', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
