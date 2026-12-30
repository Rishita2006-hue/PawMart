import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  PawPrint,
  Search,
  User,
  ShoppingBag,
  Menu,
  X,
  ShieldCheck,
  Heart,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Dog Food', to: '/shop?category=dog-food' },
  { label: 'Toys', to: '/shop?category=dog-toys' },
  { label: 'Treats', to: '/shop?category=dog-treats' },
  { label: 'Accessories', to: '/shop?category=dog-accessories' },
  { label: 'About Us', to: '/about' },
];

export default function Navbar() {
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount, wishlist } = useCart();
  const { isAuthenticated, currentUser } = useAuth();
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileOpen(false);
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <header className="navbar-wrap">
      <div className="navbar">
        <div className="navbar-top">
          <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
            <span className="brand-icon" aria-hidden="true">
              <PawPrint size={24} strokeWidth={2.5} />
            </span>
            <span className="brand-text">
              <span className="brand-name">
                Paw<span>Mart</span>
              </span>
              <span className="brand-tag">Everything your furry friend loves!</span>
            </span>
          </Link>

          <form className="nav-search" onSubmit={handleSearch} role="search">
            <Search size={18} className="nav-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search dog food, squeaky toys, treats, beds..."
              aria-label="Search products"
            />
            <button type="submit" className="nav-search-btn" aria-label="Submit search">
              <Search size={15} strokeWidth={2.5} />
            </button>
          </form>

          <div className="nav-actions">
            <Link
              to="/account?tab=wishlist"
              className="nav-action-btn hide-mobile"
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart size={20} />
              {wishlist.length > 0 && <span className="nav-badge">{wishlist.length}</span>}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="nav-action-btn"
              aria-label={isAuthenticated ? 'My Account' : 'Login'}
            >
              <User size={20} />
              <span className="hide-mobile">
                {isAuthenticated ? currentUser?.name?.split(' ')[0] : 'Login'}
              </span>
            </Link>

            <Link
              to="/cart"
              className="nav-action-btn cart-btn"
              aria-label={`Shopping cart with ${itemCount} items`}
            >
              <ShoppingBag size={20} />
              <span className="hide-mobile">Cart</span>
              {itemCount > 0 && <span className="nav-badge">{itemCount}</span>}
            </Link>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        <nav className="nav-links-bar" aria-label="Primary navigation">
          <div className="nav-links">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) => {
                  if (link.to.includes('?')) return 'nav-link';
                  return `nav-link${isActive ? ' active' : ''}`;
                }}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/contact"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Contact
            </NavLink>
          </div>

          <Link to="/admin" className="nav-admin-link">
            <ShieldCheck size={15} /> Admin
          </Link>
        </nav>
      </div>

      {/* Mobile Drawer */}
      <div className={`mobile-drawer${mobileOpen ? ' open' : ''}`}>
        <form onSubmit={handleSearch} role="search">
          <div className="input-with-icon">
            <input
              type="search"
              className="form-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search PawMart products..."
              aria-label="Search products on mobile"
            />
            <button type="submit" className="input-icon-btn" aria-label="Search">
              <Search size={18} />
            </button>
          </div>
        </form>
        <div className="mobile-drawer-links">
          {NAV_LINKS.map((link) => (
            <Link key={link.label} to={link.to} onClick={() => setMobileOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Link to="/contact" onClick={() => setMobileOpen(false)}>
            Contact Us
          </Link>
          <Link to="/account?tab=wishlist" onClick={() => setMobileOpen(false)}>
            Wishlist{wishlist.length > 0 ? ` (${wishlist.length})` : ''}
          </Link>
          <Link to={isAuthenticated ? '/account' : '/login'} onClick={() => setMobileOpen(false)}>
            {isAuthenticated ? 'My Account' : 'Login / Register'}
          </Link>
          <Link to="/orders" onClick={() => setMobileOpen(false)}>
            My Orders
          </Link>
          <Link to="/admin" onClick={() => setMobileOpen(false)}>
            Admin Dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}
