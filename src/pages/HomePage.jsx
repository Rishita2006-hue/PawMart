import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  HeartHandshake,
  Tag,
  Copy,
  Gift,
  Quote,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { subscribeNewsletterApi } from '../services/api';
import { CATEGORIES } from '../data/categories';
import { BRAND_MEDIA, CATEGORY_IMAGES } from '../data/products';
import { TESTIMONIALS } from '../data/testimonials';
import ProductCard from '../components/ProductCard';
import RatingStars from '../components/RatingStars';

const PERKS = [
  {
    icon: Truck,
    bg: '#FFE8E8',
    color: '#FF6B6B',
    title: 'Free Fast Delivery',
    desc: 'On all orders above ₹999 across India',
  },
  {
    icon: ShieldCheck,
    bg: '#E1F7F4',
    color: '#11625A',
    title: 'Vet-Approved Picks',
    desc: 'Safe ingredients & pet-tested quality',
  },
  {
    icon: RotateCcw,
    bg: '#FFF4D2',
    color: '#6B4A00',
    title: 'Easy 7-Day Returns',
    desc: 'Hassle-free exchanges on unused items',
  },
  {
    icon: HeartHandshake,
    bg: '#FFEFE2',
    color: '#C2410C',
    title: 'Happy Pup Guarantee',
    desc: 'Friendly care team ready to help',
  },
];

export default function HomePage() {
  const { products } = useStore();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [newsletterNote, setNewsletterNote] = useState('');

  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 8);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);

  const countByCategory = (slug) =>
    products.filter((p) => p.category === slug).length;

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Copied coupon code "${code}"!`);
    } catch {
      showToast(`Use code "${code}" at checkout!`, 'info');
    }
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubscribing(true);
    setNewsletterNote('');
    try {
      await subscribeNewsletterApi(trimmed);
      setSubscribed(true);
      setEmail('');
      setNewsletterNote('Welcome to the PawMart pack! Use code PAWLOVE20 at checkout.');
      showToast('Subscribed! Saved to the PawMart newsletter.');
    } catch (err) {
      if (err.status === 409) {
        setNewsletterNote(err.message || 'This email is already subscribed.');
        showToast(err.message || 'This email is already subscribed.', 'info');
      } else {
        setNewsletterNote(err.message || 'Subscription failed. Please try again.');
        showToast(err.message || 'Subscription failed.', 'error');
      }
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-card">
            <img
              src={BRAND_MEDIA.heroBanner}
              alt="Happy smiling corgi surrounded by warm autumn foliage"
              className="hero-bg-img"
            />
            <div className="hero-scrim" aria-hidden="true" />
            <div className="hero-content">
              <span className="eyebrow coral">
                <Sparkles size={14} /> Everything your furry friend loves!
              </span>
              <h1 className="hero-title">
                Everything Your <span>Furry Friend</span> Deserves!
              </h1>
              <p className="hero-desc">
                Discover wholesome kibble, tail-wagging toys, crunchy peanut butter treats,
                gentle spa care, and cloud-soft orthopedic beds — all curated with love.
              </p>
              <div className="hero-ctas">
                <Link to="/shop" className="btn btn-primary btn-lg">
                  Shop Now <ArrowRight size={18} />
                </Link>
                <Link to="/shop?category=dog-treats" className="btn btn-outline btn-lg">
                  Explore Treats
                </Link>
              </div>
              <div className="hero-trust">
                <div className="hero-trust-item">
                  <span className="hero-trust-dot">
                    <ShieldCheck size={15} />
                  </span>
                  100% Pet-Safe Materials
                </div>
                <div className="hero-trust-item">
                  <span className="hero-trust-dot" style={{ color: '#FF6B6B' }}>
                    <Truck size={15} />
                  </span>
                  25,000+ Happy Indian Pups
                </div>
              </div>
            </div>
          </div>

          {/* Perks Strip */}
          <div className="perks-strip">
            {PERKS.map((perk) => {
              const Icon = perk.icon;
              return (
                <div className="perk-card" key={perk.title}>
                  <div
                    className="perk-icon"
                    style={{ background: perk.bg, color: perk.color }}
                  >
                    <Icon size={22} />
                  </div>
                  <div>
                    <div className="perk-title">{perk.title}</div>
                    <div className="perk-desc">{perk.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow mint">Browse by Need</span>
              <h2 className="section-title">Featured Categories</h2>
              <p className="section-subtitle">
                From morning meals to bedtime snuggles, pick everything your pup loves in one spot.
              </p>
            </div>
            <Link to="/shop" className="btn btn-outline">
              View All Products <ArrowRight size={16} />
            </Link>
          </div>

          <div className="categories-grid">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="category-card"
              >
                <div className="category-thumb" style={{ background: cat.accent }}>
                  <img
                    src={CATEGORY_IMAGES[cat.slug]}
                    alt={cat.name}
                    loading="lazy"
                  />
                </div>
                <div>
                  <div className="category-name">{cat.name}</div>
                  <div className="category-count">
                    {(() => {
                      const count = countByCategory(cat.slug);
                      return `${count} ${count === 1 ? 'item' : 'items'}`;
                    })()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Best-Selling Products */}
      <section className="section" style={{ background: 'var(--bg-cream-deep)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow coral">Pup Favourites</span>
              <h2 className="section-title">Best-Selling Products</h2>
              <p className="section-subtitle">
                Top-rated goodies loved by dog parents and approved by wagging tails everywhere.
              </p>
            </div>
            <Link to="/shop?sort=popular" className="btn btn-primary">
              Shop Bestsellers <ArrowRight size={16} />
            </Link>
          </div>

          <div className="products-grid">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Special Offers & Discount Banners */}
      <section className="section">
        <div className="container">
          <div className="promo-grid">
            <div className="promo-card promo-card-main">
              <div className="promo-content">
                <span className="badge badge-coral">
                  <Tag size={12} /> Limited Time Offer
                </span>
                <h3 className="promo-title">
                  Get 20% Off Your First PawMart Box!
                </h3>
                <p className="text-secondary mb-2">
                  Stock up on tasty kibble, durable toys, and cozy essentials. Apply code at checkout.
                </p>
                <button
                  type="button"
                  className="promo-code"
                  onClick={() => handleCopyCode('PAWLOVE20')}
                  title="Click to copy promo code"
                >
                  <span>PAWLOVE20</span>
                  <Copy size={14} />
                </button>
                <div>
                  <Link to="/shop" className="btn btn-primary">
                    Claim Offer <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
              <img
                src={BRAND_MEDIA.offerBanner}
                alt="Golden retriever holding a yellow tulip"
              />
            </div>

            <div className="promo-card promo-card-side">
              <div className="promo-content">
                <span className="badge badge-sun">
                  <Gift size={12} /> Free Delivery Perks
                </span>
                <h3 className="promo-title">
                  Zero Shipping Fees Above ₹999
                </h3>
                <p style={{ opacity: 0.92, marginBottom: 22 }}>
                  Build your dog’s monthly treat &amp; grooming bundle and skip the delivery charge automatically.
                </p>
                <Link to="/shop?category=dog-beds" className="btn btn-secondary">
                  Shop Cozy Beds <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="section-tight">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow mint">Fresh Off the Shelf</span>
              <h2 className="section-title">New Arrivals</h2>
              <p className="section-subtitle">
                Brand-new formulas, soft plush buddies, and everyday gear just added this season.
              </p>
            </div>
            <Link to="/shop?filter=new" className="btn btn-outline">
              See All New <ArrowRight size={16} />
            </Link>
          </div>

          <div className="products-grid">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section">
        <div className="container">
          <div className="section-header centered">
            <span className="eyebrow">Trusted by Pet Parents</span>
            <h2 className="section-title">What Happy Packs Say</h2>
            <p className="section-subtitle">
              Real stories from dog lovers who upgraded snack time, walkies, and nap time with PawMart.
            </p>
          </div>

          <div className="testimonials-grid">
            {TESTIMONIALS.map((item) => (
              <article className="testimonial-card" key={item.id}>
                <div className="flex-between">
                  <RatingStars rating={item.rating} />
                  <Quote size={20} color="#FFD166" fill="#FFF4D2" />
                </div>
                <p className="testimonial-quote">“{item.quote}”</p>
                <div className="testimonial-author">
                  <div
                    className="author-avatar"
                    style={{ background: item.avatarColor }}
                  >
                    {item.initials}
                  </div>
                  <div>
                    <div className="author-name">
                      {item.name} · <span className="text-muted" style={{ fontWeight: 500 }}>{item.city}</span>
                    </div>
                    <div className="author-dog">{item.dogName}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="section-tight">
        <div className="container">
          <div className="newsletter-box">
            <div>
              <h2>Join the PawMart Pack!</h2>
              <p>
                Get playful dog care tips, early access to new toy drops, and an exclusive 20% welcome coupon straight to your inbox.
              </p>
            </div>
            <div>
              {subscribed ? (
                <div
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    borderRadius: 20,
                    padding: '18px 22px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Sparkles size={20} /> You’re subscribed! Use code PAWLOVE20 on your demo order.
                </div>
              ) : (
                <form className="newsletter-form" onSubmit={handleNewsletter}>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address for newsletter"
                  />
                  <button type="submit" className="btn btn-secondary" disabled={subscribing}>
                    {subscribing ? 'Saving...' : 'Subscribe'}
                  </button>
                </form>
              )}
              <p style={{ fontSize: '0.82rem', marginTop: 10, opacity: 0.92, fontWeight: newsletterNote ? 700 : 400 }}>
                {newsletterNote || 'Saved securely in PostgreSQL — zero spam, unsubscribe anytime.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
