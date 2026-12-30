import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  Tag,
  ShoppingBag,
  ArrowLeft,
  CreditCard,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  createPaymentOrderApi,
  fetchPaymentConfigApi,
  formatINR,
  markPaymentFailedApi,
  verifyPaymentApi,
} from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

export default function CheckoutPage() {
  const { items, totals, clearCart } = useCart();
  const { currentUser, addresses = [], hasBackendSession } = useAuth();
  const { placeOrder, recordVerifiedBackendOrder, backendConnected } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddress?.backendId || null
  );
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [paying, setPaying] = useState(false);

  // Auto-select default address once addresses finish loading asynchronously
  useEffect(() => {
    if (!useNewAddress && !selectedAddressId && defaultAddress?.backendId) {
      setSelectedAddressId(defaultAddress.backendId);
    }
  }, [defaultAddress, selectedAddressId, useNewAddress]);

  useEffect(() => {
    if (!hasBackendSession || !backendConnected) {
      setRazorpayReady(false);
      return;
    }
    fetchPaymentConfigApi()
      .then((cfg) => setRazorpayReady(Boolean(cfg?.razorpayConfigured)))
      .catch(() => setRazorpayReady(false));
  }, [hasBackendSession, backendConnected]);

  const [form, setForm] = useState({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    addressLine: defaultAddress?.streetAddress || defaultAddress?.line1 || '',
    city: defaultAddress?.city || '',
    state: defaultAddress?.state || '',
    pincode: defaultAddress?.pincode || '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const promoDiscount =
    appliedPromo === 'PAWLOVE20' ? Math.round(totals.subtotal * 0.2) : 0;
  const finalTotal = Math.max(0, totals.subtotal - promoDiscount) + totals.deliveryFee;

  if (items.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out yet"
          description="Add some dog goodies to your shopping cart before proceeding to checkout."
          action={
            <Link to="/shop" className="btn btn-primary">
              Browse Products
            </Link>
          }
        />
      </div>
    );
  }

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === 'PAWLOVE20') {
      setAppliedPromo('PAWLOVE20');
      showToast('Applied PAWLOVE20 — 20% demo discount unlocked!');
    } else {
      showToast('Invalid promo code. Try PAWLOVE20!', 'error');
    }
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10) next.phone = 'Enter a valid 10-digit phone number.';
    if (!form.addressLine.trim()) next.addressLine = 'Street address is required.';
    if (!form.city.trim()) next.city = 'City is required.';
    if (!form.state.trim()) next.state = 'State is required.';
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = 'Enter a valid 6-digit Indian pincode.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAddressId && !validate()) {
      showToast('Please fix the highlighted checkout fields.', 'error');
      return;
    }

    setSubmitting(true);
    const chosenSaved = addresses.find((a) => (a.backendId || a.id) === selectedAddressId);
    const fullAddress = chosenSaved
      ? `${chosenSaved.streetAddress}, ${chosenSaved.city}, ${chosenSaved.state} - ${chosenSaved.pincode}`
      : `${form.addressLine.trim()}, ${form.city.trim()}, ${form.state.trim()} - ${form.pincode.trim()}`;

    try {
      const createdOrder = await placeOrder({
        userId: currentUser?.id || 'guest',
        customerName: chosenSaved ? chosenSaved.fullName : form.fullName.trim(),
        email: form.email.trim(),
        phone: chosenSaved ? chosenSaved.phone : form.phone.trim(),
        address: fullAddress,
        addressId: chosenSaved?.backendId || null,
        deliveryDetails: chosenSaved
          ? null
          : {
              fullName: form.fullName.trim(),
              phone: form.phone.trim(),
              addressLine: form.addressLine.trim(),
              city: form.city.trim(),
              state: form.state.trim(),
              pincode: form.pincode.trim(),
            },
        items,
        deliveryNotes: form.notes.trim() || null,
        subtotal: totals.subtotal,
        promoCode: appliedPromo || null,
        promoDiscount,
        deliveryFee: totals.deliveryFee,
        total: finalTotal,
      });

      clearCart();
      showToast(`Order ${createdOrder.id} placed successfully!`);
      navigate(`/order-confirmation/${createdOrder.id}`, {
        state: { order: createdOrder, promoCode: appliedPromo, promoDiscount },
      });
    } catch (err) {
      showToast(err.message || 'Could not place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayPayment = async () => {
    if (!hasBackendSession) {
      showToast('Please sign in to pay with Razorpay Test Mode.', 'info');
      navigate('/login');
      return;
    }
    if (!selectedAddressId && !validate()) {
      showToast('Please fix the highlighted checkout fields.', 'error');
      return;
    }
    if (typeof window.Razorpay !== 'function') {
      showToast('Razorpay Checkout script failed to load. Please refresh and try again.', 'error');
      return;
    }

    setPaying(true);
    const chosenSaved = addresses.find((a) => (a.backendId || a.id) === selectedAddressId);
    const trimmedNotes = form.notes.trim();
    const payload = chosenSaved
      ? {
          addressId: Number(chosenSaved.backendId),
          ...(appliedPromo ? { promoCode: appliedPromo } : {}),
          ...(trimmedNotes ? { deliveryNotes: trimmedNotes } : {}),
        }
      : {
          deliveryAddress: {
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            streetAddress: form.addressLine.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
            label: 'Home',
          },
          ...(appliedPromo ? { promoCode: appliedPromo } : {}),
          ...(trimmedNotes ? { deliveryNotes: trimmedNotes } : {}),
        };

    try {
      const paymentOrder = await createPaymentOrderApi(payload);
      const options = {
        key: paymentOrder.keyId,
        amount: paymentOrder.amountPaise,
        currency: paymentOrder.currency,
        name: 'PawMart',
        description: `Order ${paymentOrder.orderNumber} (Test Mode)`,
        order_id: paymentOrder.razorpayOrderId,
        prefill: {
          name: chosenSaved ? chosenSaved.fullName : form.fullName.trim(),
          email: currentUser?.email || form.email.trim(),
          contact: chosenSaved ? chosenSaved.phone : form.phone.trim(),
        },
        theme: { color: '#FF6B6B' },
        handler: async (response) => {
          try {
            const verifiedOrder = await verifyPaymentApi({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            const mapped = await recordVerifiedBackendOrder(verifiedOrder);
            clearCart();
            showToast(`Test payment verified! Order ${mapped.id} confirmed.`);
            navigate(`/order-confirmation/${mapped.id}`, {
              state: { order: mapped, promoCode: appliedPromo, promoDiscount },
            });
          } catch (err) {
            showToast(err.message || 'Payment signature verification failed.', 'error');
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            markPaymentFailedApi(paymentOrder.razorpayOrderId).catch(() => {});
            showToast('Payment cancelled. Your cart items are still saved.', 'info');
            setPaying(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failure) => {
        markPaymentFailedApi(paymentOrder.razorpayOrderId).catch(() => {});
        const msg = failure?.error?.description || 'Razorpay test payment failed.';
        showToast(msg, 'error');
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      showToast(err.message || 'Unable to start Razorpay test checkout.', 'error');
      setPaying(false);
    }
  };

  return (
    <div>
      <section className="page-header">
        <div className="container">
          <Breadcrumb
            items={[
              { label: 'Cart', to: '/cart' },
              { label: 'Checkout' },
            ]}
          />
          <h1>Checkout</h1>
          <p>Review your delivery address and complete your order with Razorpay Test Mode or place a simulated order.</p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        <div className="demo-notice info mb-3">
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Razorpay Test Mode:</strong> Orders and verified test payments are saved securely in PostgreSQL. Only test keys (<code>rzp_test_...</code>) are permitted — no real money is charged.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="two-col-layout" noValidate>
          <div className="card card-padded">
            <h3 className="mb-3">Customer &amp; Delivery Details</h3>

            {addresses.length > 0 && (
              <div className="mb-3">
                <div className="form-label mb-1">Choose a Saved Address</div>
                <div className="form-row">
                  {addresses.map((addr) => {
                    const aid = addr.backendId || addr.id;
                    const active = selectedAddressId === aid;
                    return (
                      <button
                        key={aid}
                        type="button"
                        onClick={() => {
                          setUseNewAddress(false);
                          setSelectedAddressId(aid);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: 14,
                          borderRadius: 'var(--radius-md)',
                          border: active ? '2px solid var(--mint)' : '1px solid var(--border-strong)',
                          background: active ? 'var(--mint-soft)' : 'var(--bg-surface-soft)',
                        }}
                      >
                        <div className="flex-between mb-1">
                          <span className="badge badge-mint-soft">{addr.label}</span>
                          {active && <span className="badge badge-mint">Selected</span>}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{addr.fullName}</div>
                        <div className="text-secondary" style={{ fontSize: '0.82rem' }}>
                          {addr.streetAddress}, {addr.city}, {addr.state} — {addr.pincode}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {selectedAddressId && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm mt-1"
                    onClick={() => {
                      setUseNewAddress(true);
                      setSelectedAddressId(null);
                    }}
                  >
                    + Enter a new delivery address instead
                  </button>
                )}
              </div>
            )}

            {!selectedAddressId && (
              <>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="fullName">Full Name *</label>
                <input
                  id="fullName"
                  type="text"
                  className={`form-input${errors.fullName ? ' error' : ''}`}
                  value={form.fullName}
                  onChange={handleChange('fullName')}
                  placeholder="Priya Menon"
                />
                {errors.fullName && <span className="form-error">{errors.fullName}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="phone">Phone Number *</label>
                <input
                  id="phone"
                  type="tel"
                  className={`form-input${errors.phone ? ' error' : ''}`}
                  value={form.phone}
                  onChange={handleChange('phone')}
                  placeholder="+91 98765 43210"
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address *</label>
              <input
                id="email"
                type="email"
                className={`form-input${errors.email ? ' error' : ''}`}
                value={form.email}
                onChange={handleChange('email')}
                placeholder="priya@example.com"
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="addressLine">Delivery Address *</label>
              <input
                id="addressLine"
                type="text"
                className={`form-input${errors.addressLine ? ' error' : ''}`}
                value={form.addressLine}
                onChange={handleChange('addressLine')}
                placeholder="Flat / House No., Street, Landmark"
              />
              {errors.addressLine && <span className="form-error">{errors.addressLine}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="city">City *</label>
                <input
                  id="city"
                  type="text"
                  className={`form-input${errors.city ? ' error' : ''}`}
                  value={form.city}
                  onChange={handleChange('city')}
                  placeholder="Bengaluru"
                />
                {errors.city && <span className="form-error">{errors.city}</span>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="state">State *</label>
                <input
                  id="state"
                  type="text"
                  className={`form-input${errors.state ? ' error' : ''}`}
                  value={form.state}
                  onChange={handleChange('state')}
                  placeholder="Karnataka"
                />
                {errors.state && <span className="form-error">{errors.state}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="pincode">Pincode *</label>
                <input
                  id="pincode"
                  type="text"
                  maxLength={6}
                  className={`form-input${errors.pincode ? ' error' : ''}`}
                  value={form.pincode}
                  onChange={handleChange('pincode')}
                  placeholder="560038"
                />
                {errors.pincode && <span className="form-error">{errors.pincode}</span>}
              </div>
            </div>
              </>
            )}

            <div className="form-group mt-2">
              <label className="form-label" htmlFor="notes">Delivery Note (Optional)</label>
              <input
                id="notes"
                type="text"
                maxLength={500}
                className="form-input"
                value={form.notes}
                onChange={handleChange('notes')}
                placeholder="Gate code, call before delivery..."
              />
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'var(--mint-soft)',
                border: '1px solid #A7E7DF',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                marginTop: 8,
              }}
            >
              <CheckCircle2 size={20} color="#11625A" />
              <div style={{ fontSize: '0.88rem', color: 'var(--mint-ink)' }}>
                <strong>Payment Options:</strong>{' '}
                {razorpayReady
                  ? 'Razorpay Test Mode is active (Netbanking, domestic Indian test cards, or wallets — international cards are disabled by default on Indian test accounts), or place a simulated order below.'
                  : 'Simulated Order is ready now. Online Razorpay checkout is currently unavailable.'}
              </div>
            </div>
          </div>

          <aside className="summary-card">
            <h3 className="mb-2">Order Summary</h3>

            <div style={{ maxHeight: 240, overflowY: 'auto', marginBottom: 16 }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                      Qty: {item.quantity}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {formatINR((item.discountPrice ?? item.price) * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-gap mb-2 checkout-promo-row" style={{ flexWrap: 'nowrap' }}>
              <input
                type="text"
                className="form-input"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (PAWLOVE20)"
                aria-label="Promo code"
                style={{ padding: '9px 12px' }}
              />
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={applyPromo}
                style={{ flexShrink: 0 }}
              >
                <Tag size={14} /> Apply
              </button>
            </div>

            <div className="summary-row">
              <span>Subtotal</span>
              <strong>{formatINR(totals.subtotal)}</strong>
            </div>
            {promoDiscount > 0 && (
              <div className="summary-row" style={{ color: 'var(--success)' }}>
                <span>Promo ({appliedPromo} −20%)</span>
                <strong>− {formatINR(promoDiscount)}</strong>
              </div>
            )}
            <div className="summary-row">
              <span>Delivery Charges</span>
              <strong style={{ color: totals.deliveryFee === 0 ? 'var(--success)' : 'var(--ink)' }}>
                {totals.deliveryFee === 0 ? 'FREE' : formatINR(totals.deliveryFee)}
              </strong>
            </div>
            <div className="summary-row total">
              <span>Final Total</span>
              <span>{formatINR(finalTotal)}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg btn-full mt-2"
              onClick={handleRazorpayPayment}
              disabled={paying || submitting}
            >
              <CreditCard size={18} />
              {paying
                ? 'Opening Razorpay Test...'
                : `Pay with Razorpay (Test) · ${formatINR(finalTotal)}`}
            </button>

            <button
              type="submit"
              className="btn btn-outline btn-full mt-2"
              disabled={submitting || paying}
            >
              {submitting ? 'Placing Order...' : `Place Simulated Order · ${formatINR(finalTotal)}`}
            </button>

            <Link to="/cart" className="btn btn-ghost btn-sm btn-full mt-1">
              <ArrowLeft size={14} /> Back to Cart
            </Link>
          </aside>
        </form>
      </div>
    </div>
  );
}
