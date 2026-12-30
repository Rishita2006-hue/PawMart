import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  Truck,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR, FREE_DELIVERY_THRESHOLD } from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import QuantityStepper from '../components/QuantityStepper';
import EmptyState from '../components/EmptyState';

export default function CartPage() {
  const { items, totals, updateQuantity, removeFromCart, clearCart } = useCart();
  const { showToast } = useToast();

  const progressPct = Math.min(
    100,
    Math.round((totals.subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const handleRemove = async (item) => {
    try {
      await removeFromCart(item.id);
      showToast(`Removed "${item.name}" from cart.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove item.', 'error');
    }
  };

  const handleUpdateQty = async (productId, qty) => {
    try {
      await updateQuantity(productId, qty);
    } catch (err) {
      showToast(err.message || 'Could not update quantity.', 'error');
    }
  };

  return (
    <div>
      <section className="page-header">
        <div className="container">
          <Breadcrumb items={[{ label: 'Shopping Cart' }]} />
          <h1>Your Shopping Cart</h1>
          <p>Review your pup’s favourite picks before heading to our quick demo checkout.</p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        {items.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is feeling a little lonely"
            description="Looks like you haven’t added any treats, toys, or comfy beds yet. Let’s spoil your furry friend!"
            action={
              <Link to="/shop" className="btn btn-primary btn-lg">
                Start Shopping <ArrowRight size={18} />
              </Link>
            }
          />
        ) : (
          <div className="two-col-layout">
            <div>
              {/* Free Delivery Progress Bar */}
              <div className="card mb-2" style={{ padding: '16px 20px', background: 'var(--mint-soft)', borderColor: '#A7E7DF' }}>
                <div className="flex-gap mb-1" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--mint-ink)' }}>
                  <Truck size={18} />
                  {totals.freeDeliveryRemaining === 0 ? (
                    <span>Yay! Your order unlocks FREE delivery!</span>
                  ) : (
                    <span>
                      Add {formatINR(totals.freeDeliveryRemaining)} more to unlock FREE delivery!
                    </span>
                  )}
                </div>
                <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.75)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${progressPct}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: 'var(--mint)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
              </div>

              {items.map((item) => {
                const unitPrice = item.discountPrice ?? item.price;
                return (
                  <div className="cart-item" key={item.id}>
                    <Link to={`/product/${item.id}`}>
                      <img src={item.image} alt={item.name} className="cart-item-img" />
                    </Link>

                    <div>
                      <Link
                        to={`/product/${item.id}`}
                        style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem', fontWeight: 600 }}
                      >
                        {item.name}
                      </Link>
                      <div className="flex-gap mt-1">
                        <span style={{ fontWeight: 800 }}>{formatINR(unitPrice)}</span>
                        {item.discountPrice && (
                          <span className="price-original">{formatINR(item.price)}</span>
                        )}
                      </div>
                      <div className="mt-2">
                        <QuantityStepper
                          value={item.quantity}
                          onChange={(qty) => handleUpdateQty(item.id, qty)}
                          min={1}
                          max={item.stock || 99}
                        />
                      </div>
                    </div>

                    <div
                      className="cart-item-actions"
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 16 }}
                    >
                      <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>
                        {formatINR(unitPrice * item.quantity)}
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemove(item)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="flex-between mt-3">
                <Link to="/shop" className="btn btn-outline btn-sm">
                  <ArrowLeft size={15} /> Continue Shopping
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    clearCart();
                    showToast('Cart cleared.', 'info');
                  }}
                >
                  Clear Cart
                </button>
              </div>
            </div>

            {/* Order Summary */}
            <aside className="summary-card">
              <h3 className="mb-2">Order Summary</h3>
              <div className="summary-row">
                <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <strong style={{ color: 'var(--ink)' }}>{formatINR(totals.subtotal)}</strong>
              </div>
              {totals.savings > 0 && (
                <div className="summary-row" style={{ color: 'var(--success)' }}>
                  <span>You Save (Discounts)</span>
                  <strong>− {formatINR(totals.savings)}</strong>
                </div>
              )}
              <div className="summary-row">
                <span>Delivery Charges</span>
                <strong style={{ color: totals.deliveryFee === 0 ? 'var(--success)' : 'var(--ink)' }}>
                  {totals.deliveryFee === 0 ? 'FREE' : formatINR(totals.deliveryFee)}
                </strong>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <span>{formatINR(totals.total)}</span>
              </div>

              <div className="demo-notice info mt-2 mb-2">
                <Sparkles size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Try promo code <strong>PAWLOVE20</strong> on the checkout page for 20% off your demo order!
                </span>
              </div>

              <Link to="/checkout" className="btn btn-primary btn-lg btn-full">
                Proceed to Checkout <ArrowRight size={18} />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
