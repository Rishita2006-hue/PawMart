import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  CheckCircle2,
  Truck,
  ShieldCheck,
  RotateCcw,
  ArrowLeft,
  Zap,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import RatingStars from '../components/RatingStars';
import QuantityStepper from '../components/QuantityStepper';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useStore();
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);

  const product = products.find((p) => p.id === id);

  if (!product) {
    return (
      <div className="container section">
        <EmptyState
          title="Product not found"
          description="We couldn’t find that product in the PawMart catalog. It may have been removed in the Admin demo."
          action={
            <Link to="/shop" className="btn btn-primary">
              Back to Shop
            </Link>
          }
        />
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const wishlisted = isWishlisted(product.id);
  const effectivePrice = product.discountPrice ?? product.price;
  const discountPct = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  const fallbackRelated =
    relatedProducts.length > 0
      ? relatedProducts
      : products.filter((p) => p.id !== product.id).slice(0, 4);

  const handleAddToCart = async () => {
    if (outOfStock) return;
    try {
      await addToCart(product, quantity);
      showToast(`Added ${quantity} × "${product.name}" to your cart!`);
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    }
  };

  const handleBuyNow = async () => {
    if (outOfStock) return;
    try {
      await addToCart(product, quantity);
      navigate('/checkout');
    } catch (err) {
      showToast(err.message || 'Could not proceed to checkout.', 'error');
    }
  };

  const handleWishlist = async () => {
    try {
      const added = await toggleWishlist(product.id);
      showToast(
        added ? `Saved "${product.name}" to wishlist!` : 'Removed from wishlist',
        'info'
      );
    } catch (err) {
      showToast(err.message || 'Could not update wishlist.', err.requiresAuth ? 'info' : 'error');
    }
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 72 }}>
      <div className="flex-between mb-2">
        <Breadcrumb
          items={[
            { label: 'Shop', to: '/shop' },
            { label: product.categoryLabel, to: `/shop?category=${product.category}` },
            { label: product.name },
          ]}
        />
        <Link to="/shop" className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} /> Back to Shop
        </Link>
      </div>

      <div className="product-detail-grid">
        <div className="product-detail-image">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="product-detail-info">
          <div className="flex-gap">
            <span className="badge badge-mint-soft">{product.categoryLabel}</span>
            {product.isBestSeller && <span className="badge badge-sun">Best Seller</span>}
            {product.isNewArrival && <span className="badge badge-mint">New Arrival</span>}
            <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
              SKU: {product.sku}
            </span>
          </div>

          <h1>{product.name}</h1>

          <div className="flex-gap">
            <RatingStars rating={product.rating} count={product.reviewCount} size={16} />
            <span className="text-muted">•</span>
            {outOfStock ? (
              <span className="badge badge-danger">Out of Stock</span>
            ) : product.stock <= 10 ? (
              <span className="badge badge-warning">Only {product.stock} left in stock</span>
            ) : (
              <span className="badge badge-success">In Stock ({product.stock} available)</span>
            )}
          </div>

          <div className="detail-price-box">
            <span className="detail-price">{formatINR(effectivePrice)}</span>
            {product.discountPrice && (
              <>
                <span className="detail-price-old">{formatINR(product.price)}</span>
                <span className="badge badge-coral">Save {discountPct}%</span>
              </>
            )}
          </div>

          <p className="text-secondary" style={{ fontSize: '1rem', lineHeight: 1.7 }}>
            {product.description}
          </p>

          <div className="detail-actions">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              min={1}
              max={Math.max(1, product.stock)}
            />
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleAddToCart}
              disabled={outOfStock}
            >
              <ShoppingBag size={18} />
              {outOfStock ? 'Sold Out' : 'Add to Cart'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={handleBuyNow}
              disabled={outOfStock}
            >
              <Zap size={18} /> Buy Now
            </button>
            <button
              type="button"
              className={`wishlist-btn${wishlisted ? ' active' : ''}`}
              style={{ position: 'static', width: 48, height: 48, border: '2px solid var(--border-strong)' }}
              onClick={handleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart size={20} fill={wishlisted ? '#FF6B6B' : 'none'} />
            </button>
          </div>

          <div className="detail-highlights">
            {(product.highlights || []).map((line) => (
              <div className="highlight-item" key={line}>
                <CheckCircle2 size={18} color="#2EC4B6" style={{ flexShrink: 0 }} />
                <span>{line}</span>
              </div>
            ))}
          </div>

          <div
            className="card mt-3"
            style={{
              padding: 18,
              background: 'var(--bg-surface-soft)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 14,
            }}
          >
            <div className="flex-gap" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              <Truck size={18} color="#FF6B6B" />
              <span>Free shipping ₹999+</span>
            </div>
            <div className="flex-gap" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              <ShieldCheck size={18} color="#2EC4B6" />
              <span>Quality verified</span>
            </div>
            <div className="flex-gap" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              <RotateCcw size={18} color="#D97706" />
              <span>7-day easy returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <section style={{ marginTop: 72 }}>
        <div className="section-header">
          <div>
            <span className="eyebrow">You Might Also Love</span>
            <h2 className="section-title">Paws-itively Great Matches</h2>
          </div>
          <Link to={`/shop?category=${product.category}`} className="btn btn-outline btn-sm">
            More in {product.categoryLabel}
          </Link>
        </div>
        <div className="products-grid">
          {fallbackRelated.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </section>
    </div>
  );
}
