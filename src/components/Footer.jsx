import { Link } from 'react-router-dom';
import {
  PawPrint,
  Mail,
  Phone,
  MapPin,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
} from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo">
              <span className="brand-icon" aria-hidden="true">
                <PawPrint size={24} strokeWidth={2.5} />
              </span>
              <span className="footer-brand-name">
                Paw<span>Mart</span>
              </span>
            </Link>
            <p className="footer-desc">
              Everything your furry friend loves! Thoughtfully curated dog food, playful
              toys, wholesome treats, grooming care, and cloud-soft beds delivered across
              India.
            </p>
            <div className="footer-socials" aria-label="Social media">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="Instagram">
                <Instagram size={18} />
              </a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="Facebook">
                <Facebook size={18} />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="YouTube">
                <Youtube size={18} />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-btn" aria-label="Twitter">
                <Twitter size={18} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Shop Categories</h4>
            <div className="footer-links">
              <Link to="/shop?category=dog-food">Dog Food</Link>
              <Link to="/shop?category=dog-toys">Dog Toys</Link>
              <Link to="/shop?category=dog-treats">Dog Treats</Link>
              <Link to="/shop?category=dog-accessories">Accessories</Link>
              <Link to="/shop?category=grooming-products">Grooming Products</Link>
              <Link to="/shop?category=dog-beds">Dog Beds</Link>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Helpful Links</h4>
            <div className="footer-links">
              <Link to="/about">About PawMart</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/account">My Account</Link>
              <Link to="/orders">Track My Orders</Link>
              <Link to="/cart">Shopping Cart</Link>
              <Link to="/admin">Admin Dashboard (Demo)</Link>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Get in Touch</h4>
            <div className="footer-contact-item">
              <MapPin size={17} style={{ flexShrink: 0, marginTop: 2, color: '#FFD166' }} />
              <span>12th Main Road, Indiranagar, Bengaluru, Karnataka 560038 (Demo Address)</span>
            </div>
            <div className="footer-contact-item">
              <Phone size={17} style={{ flexShrink: 0, color: '#FFD166' }} />
              <span>+91 98765 43210 (Mon–Sat, 9 AM – 7 PM)</span>
            </div>
            <div className="footer-contact-item">
              <Mail size={17} style={{ flexShrink: 0, color: '#FFD166' }} />
              <span>care@pawmart.demo</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 PawMart Pet Care Pvt. Ltd. Demo storefront — no real payments collected.</span>
          <span>Prepared for Java 21 · Spring Boot · PostgreSQL integration</span>
        </div>
      </div>
    </footer>
  );
}
