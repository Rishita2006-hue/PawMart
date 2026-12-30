import { Link } from 'react-router-dom';
import { Package, MapPin, Calendar, ArrowRight, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

const STATUS_STYLE = {
  Delivered: 'badge-success',
  Shipped: 'badge-info',
  Processing: 'badge-sun',
  Pending: 'badge-warning',
  Cancelled: 'badge-danger',
};

export default function OrdersPage() {
  const { currentUser, isAuthenticated } = useAuth();
  const { orders, ordersLoading } = useStore();

  if (!isAuthenticated) {
    return (
      <div className="container section">
        <EmptyState
          icon={Package}
          title="Sign in to view your orders"
          description="Log in to your PawMart account to track your order history, payment status, and delivery details."
          action={
            <div className="flex-gap" style={{ justifyContent: 'center' }}>
              <Link to="/login" className="btn btn-primary btn-lg">
                Go to Login
              </Link>
              <Link to="/shop" className="btn btn-outline btn-lg">
                Browse Products
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const visibleOrders =
    currentUser?.role === 'CUSTOMER'
      ? orders.filter(
          (o) =>
            o.userId === currentUser.id ||
            o.email.toLowerCase() === currentUser.email.toLowerCase()
        )
      : orders;

  return (
    <div>
      <section className="page-header">
        <div className="container flex-between">
          <div>
            <Breadcrumb
              items={[
                { label: 'My Account', to: '/account' },
                { label: 'My Orders' },
              ]}
            />
            <h1>My Orders</h1>
            <p>
              {currentUser?.role === 'CUSTOMER'
                ? `Order history for ${currentUser.name} (${currentUser.email}).`
                : 'Viewing all customer orders synced from PostgreSQL.'}
            </p>
          </div>
          <Link to="/shop" className="btn btn-primary">
            <ShoppingBag size={17} /> Shop Again
          </Link>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        {ordersLoading && visibleOrders.length === 0 ? (
          <div className="card card-padded" style={{ textAlign: 'center' }}>
            <p className="text-secondary">Loading your orders...</p>
          </div>
        ) : visibleOrders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="You haven’t placed any orders yet"
            description="Once you place an order through checkout, you can track its items, payment status, and delivery details right here."
            action={
              <Link to="/shop" className="btn btn-primary btn-lg">
                Start Shopping <ArrowRight size={18} />
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {visibleOrders.map((order) => (
              <article className="card card-padded" key={order.id}>
                <div
                  className="flex-between mb-2"
                  style={{ paddingBottom: 14, borderBottom: '1px dashed var(--border)' }}
                >
                  <div className="flex-gap">
                    <span
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'var(--sun-soft)',
                        color: 'var(--sun-ink)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Package size={20} />
                    </span>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700 }}>
                        Order {order.id}
                      </div>
                      <div className="flex-gap text-muted" style={{ fontSize: '0.82rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={13} /> {order.createdAt}
                        </span>
                        <span>• {order.customerName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-gap">
                    <span className={`badge ${STATUS_STYLE[order.status] || 'badge-sun'}`}>
                      {order.status}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: '1.15rem' }}>
                      {formatINR(order.total)}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                  <div>
                    <div className="text-muted mb-1" style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase' }}>
                      Items ({order.items.length})
                    </div>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {order.items.map((item, idx) => (
                        <li
                          key={`${item.productId}-${idx}`}
                          className="flex-between"
                          style={{ fontSize: '0.9rem' }}
                        >
                          <span>
                            <strong>{item.quantity}×</strong> {item.name}
                          </span>
                          <span className="text-muted">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-md)' }}>
                    <div className="flex-gap mb-1" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                      <MapPin size={14} color="#FF6B6B" /> Shipping Destination
                    </div>
                    <p className="text-secondary" style={{ fontSize: '0.86rem' }}>
                      {order.address}
                    </p>
                    {order.deliveryNotes && (
                      <p className="text-secondary mt-1" style={{ fontSize: '0.82rem' }}>
                        <strong>Note:</strong> {order.deliveryNotes}
                      </p>
                    )}
                    <p className="text-muted mt-1" style={{ fontSize: '0.78rem' }}>
                      {order.paymentMethod}
                      {order.paymentStatus ? ` · Payment: ${order.paymentStatus}` : ''}
                    </p>
                    {order.razorpayPaymentId && (
                      <p className="text-muted" style={{ fontSize: '0.76rem' }}>
                        Ref: <code>{order.razorpayPaymentId}</code>
                      </p>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <Link
                    to={`/order-confirmation/${order.id}`}
                    className="btn btn-outline btn-sm"
                  >
                    View Details <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
