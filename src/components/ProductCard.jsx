import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { formatINR } from '../services/api';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import RatingStars from './RatingStars';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCart();
  const { showToast } = useToast();
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  const discountPct = product.discountPrice
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  const handleAdd = async () => {
    if (outOfStock) return;
    try {
      await addToCart(product, 1);
      showToast(`Added "${product.name}" to your cart!`);
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    }
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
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
    <article className="product-card">
      <div className="product-media">
        <div className="product-badges">
          {discountPct > 0 && <span className="badge badge-coral">-{discountPct}%</span>}
          {product.isNewArrival && <span className="badge badge-mint">New</span>}
          {outOfStock && <span className="badge badge-danger">Out of Stock</span>}
          {!outOfStock && product.stock <= 10 && (
            <span className="badge badge-sun">Low Stock</span>
          )}
        </div>

        <button
          type="button"
          className={`wishlist-btn${wishlisted ? ' active' : ''}`}
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={18} fill={wishlisted ? '#FF6B6B' : 'none'} />
        </button>

        <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-category-label">{product.categoryLabel}</span>
          <RatingStars rating={product.rating} size={13} />
        </div>

        <Link to={`/product/${product.id}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-footer">
          <div className="price-group">
            <span className="price-current">
              {formatINR(product.discountPrice ?? product.price)}
            </span>
            {product.discountPrice && (
              <span className="price-original">{formatINR(product.price)}</span>
            )}
          </div>

          <button
            type="button"
            className="add-cart-btn"
            onClick={handleAdd}
            disabled={outOfStock}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={15} />
            <span>{outOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
