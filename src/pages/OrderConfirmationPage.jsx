import { Link, useLocation, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  MapPin,
  Phone,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../services/api';
import EmptyState from '../components/EmptyState';

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const { orders, ordersLoading } = useStore();

  const order =
    location.state?.order || orders.find((o) => o.id === orderId);
  const promoCode = order?.promoCode || location.state?.promoCode;
  const promoDiscount = order?.discountAmount ?? location.state?.promoDiscount ?? 0;
  const isPersisted = Boolean(order?.backendId);

  if (!order && ordersLoading) {
    return (
      <div className="container section" style={{ maxWidth: 780 }}>
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <p className="text-secondary">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container section">
        <EmptyState
          icon={Package}
          title="Order not found"
          description="We couldn’t locate that order ID. View all your recent orders below."
          action={
            <Link to="/orders" className="btn btn-primary">
              View My Orders
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container section" style={{ maxWidth: 780 }}>
      <div className="card card-padded" style={{ textAlign: 'center' }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'var(--mint-soft)',
            color: 'var(--mint)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
          }}
        >
          <CheckCircle2 size={42} />
        </div>

        <span className="badge badge-sun mb-1">
          {isPersisted ? 'Order Confirmed' : 'Demo Order Confirmed'}
        </span>
        <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', marginBottom: 8 }}>
          Woof Woof! Thank You, {order.customerName.split(' ')[0]}!
        </h1>
        <p className="text-secondary" style={{ maxWidth: 500, margin: '0 auto 24px' }}>
          {order.paymentStatus === 'PAID'
            ? 'Your Razorpay Test Mode payment was verified and your order is saved in PostgreSQL. No real money was charged.'
            : isPersisted
              ? 'Your PawMart order has been saved to PostgreSQL. No real payment was charged.'
              : 'Your simulated PawMart order has been recorded locally because you are in guest/demo mode. No real payment was charged.'}
        </p>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--bg-cream)',
            border: '2px dashed var(--border-strong)',
            padding: '10px 22px',
            borderRadius: 'var(--radius-pill)',
            fontWeight: 800,
            marginBottom: 28,
          }}
        >
          <Package size={18} color="#FF6B6B" />
          <span>Order ID: {order.id}</span>
        </div>

        <div style={{ textAlign: 'left', borderTop: '1px solid var(--border)', paddingTop: 24 }}>
          <div className="form-row mb-3">
            <div style={{ background: 'var(--bg-cream)', padding: 16, borderRadius: 'var(--radius-md)' }}>
              <div className="flex-gap mb-1" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                <MapPin size={16} color="#FF6B6B" /> Delivery Address
              </div>
              <p className="text-secondary" style={{ fontSize: '0.88rem' }}>
                {order.customerName}<br />
                {order.address}
              </p>
              {order.deliveryNotes && (
                <p className="text-secondary mt-1" style={{ fontSize: '0.84rem' }}>
                  <strong>Delivery Note:</strong> {order.deliveryNotes}
                </p>
              )}
            </div>
            <div style={{ background: 'var(--bg-cream)', padding: 16, borderRadius: 'var(--radius-md)' }}>
              <div className="flex-gap mb-1" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                <Phone size={16} color="#2EC4B6" /> Contact &amp; Status
              </div>
              <p className="text-secondary" style={{ fontSize: '0.88rem' }}>
                {order.phone}<br />
                {order.email}
              </p>
              <div className="flex-gap mt-1">
                <span className="badge badge-warning">Status: {order.status}</span>
                {order.paymentStatus && (
                  <span
                    className={`badge ${
                      order.paymentStatus === 'PAID'
                        ? 'badge-success'
                        : order.paymentStatus === 'FAILED'
                          ? 'badge-danger'
                          : 'badge-sun-soft'
                    }`}
                  >
                    Payment: {order.paymentStatus}
                  </span>
                )}
              </div>
              {order.razorpayPaymentId && (
                <p className="text-muted mt-1" style={{ fontSize: '0.78rem' }}>
                  Payment ID: <code>{order.razorpayPaymentId}</code>
                </p>
              )}
            </div>
          </div>

          <h3 className="mb-2">Items Ordered</h3>
          <div className="table-wrap mb-2">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Qty</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatINR(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>{formatINR(order.subtotal)}</strong>
          </div>
          {promoCode && promoDiscount > 0 && (
            <div className="summary-row" style={{ color: 'var(--success)' }}>
              <span>Promo Discount ({promoCode})</span>
              <strong>− {formatINR(promoDiscount)}</strong>
            </div>
          )}
          <div className="summary-row">
            <span>Delivery Charges</span>
            <strong>{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</strong>
          </div>
          <div className="summary-row total">
            <span>Final Total</span>
            <span>{formatINR(order.total)}</span>
          </div>
        </div>

        <div className="flex-gap mt-3" style={{ justifyContent: 'center' }}>
          <Link to="/orders" className="btn btn-outline btn-lg">
            View My Orders
          </Link>
          <Link to="/shop" className="btn btn-primary btn-lg">
            <ShoppingBag size={18} /> Continue Shopping <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
