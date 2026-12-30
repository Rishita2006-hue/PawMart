import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  IndianRupee,
  Plus,
  Pencil,
  Trash2,
  ShieldCheck,
  Lock,
  X,
  RefreshCw,
  Minus,
  Mail,
  Eye,
  MapPin,
  CreditCard,
  Calendar,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, getCategoryBySlug } from '../data/categories';
import { CATEGORY_IMAGES } from '../data/products';
import { ORDER_STATUSES } from '../data/demoOrders';
import {
  fetchAdminCustomersApi,
  fetchAdminMessagesApi,
  formatINR,
} from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import EmptyState from '../components/EmptyState';

const STATUS_BADGE = {
  Delivered: 'badge-success',
  Shipped: 'badge-info',
  Processing: 'badge-sun',
  Pending: 'badge-warning',
  Cancelled: 'badge-danger',
};

const PAYMENT_STATUS_BADGE = {
  PAID: 'badge-success',
  FAILED: 'badge-danger',
  PENDING: 'badge-warning',
  UNPAID: 'badge-warning',
  SIMULATED: 'badge-sun-soft',
};

const EMPTY_PRODUCT = {
  name: '',
  sku: '',
  category: 'dog-food',
  price: '',
  discountPrice: '',
  stock: '20',
  description: '',
  isBestSeller: false,
  isNewArrival: true,
};

export default function AdminPage() {
  const {
    products,
    orders,
    backendConnected,
    refreshProducts,
    refreshOrders,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    updateOrderStatus,
  } = useStore();
  const { currentUser, hasBackendSession, authLoading } = useAuth();
  const isLiveAdmin = backendConnected && hasBackendSession && currentUser?.role === 'ADMIN';
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [formErrors, setFormErrors] = useState({});
  const [remoteCustomers, setRemoteCustomers] = useState([]);
  const [customersError, setCustomersError] = useState('');
  const [contactMessages, setContactMessages] = useState([]);
  const [messagesError, setMessagesError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadAdminExtras = async () => {
    setCustomersError('');
    setMessagesError('');
    const [custResult, msgResult] = await Promise.allSettled([
      fetchAdminCustomersApi(),
      fetchAdminMessagesApi(),
    ]);
    if (custResult.status === 'fulfilled' && Array.isArray(custResult.value)) {
      setRemoteCustomers(custResult.value);
    } else if (custResult.status === 'rejected') {
      setCustomersError(custResult.reason?.message || 'Failed to load customers.');
    }
    if (msgResult.status === 'fulfilled' && Array.isArray(msgResult.value)) {
      setContactMessages(msgResult.value);
    } else if (msgResult.status === 'rejected') {
      setMessagesError(msgResult.reason?.message || 'Failed to load contact messages.');
    }
  };

  useEffect(() => {
    if (!isLiveAdmin) {
      setRemoteCustomers([]);
      setContactMessages([]);
      return;
    }
    loadAdminExtras();
  }, [isLiveAdmin]);

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  useEffect(() => {
    if (!selectedOrderId) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedOrderId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOrderId]);

  const customerList = remoteCustomers;
  const totalRevenue = orders
    .filter(
      (o) =>
        String(o.paymentStatus || '').toUpperCase() === 'PAID' &&
        o.status !== 'Cancelled'
    )
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const lowStockCount = products.filter((p) => p.stock <= 10).length;

  const openAddModal = () => {
    setEditingId(null);
    setProductForm(EMPTY_PRODUCT);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setProductForm({
      name: product.name,
      sku: product.sku || '',
      category: product.category,
      price: String(product.price),
      discountPrice: product.discountPrice ? String(product.discountPrice) : '',
      stock: String(product.stock),
      description: product.description || '',
      isBestSeller: Boolean(product.isBestSeller),
      isNewArrival: Boolean(product.isNewArrival),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!productForm.name.trim()) errs.name = 'Product name is required.';
    if (!productForm.price || Number(productForm.price) <= 0) {
      errs.price = 'Enter a valid price in ₹.';
    }
    if (
      productForm.discountPrice &&
      Number(productForm.discountPrice) >= Number(productForm.price)
    ) {
      errs.discountPrice = 'Discount price must be lower than regular price.';
    }
    if (productForm.stock === '' || Number(productForm.stock) < 0) {
      errs.stock = 'Stock cannot be negative.';
    }
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const categoryObj = getCategoryBySlug(productForm.category);
    const payload = {
      name: productForm.name.trim(),
      sku: productForm.sku.trim() || undefined,
      category: productForm.category,
      categoryLabel: categoryObj?.name || 'Dog Products',
      price: Number(productForm.price),
      discountPrice: productForm.discountPrice ? Number(productForm.discountPrice) : null,
      stock: Number(productForm.stock),
      description:
        productForm.description.trim() ||
        'Thoughtfully selected PawMart product made for happy, healthy dogs.',
      isBestSeller: productForm.isBestSeller,
      isNewArrival: productForm.isNewArrival,
      image: CATEGORY_IMAGES[productForm.category],
    };

    try {
      if (editingId) {
        const existing = products.find((p) => p.id === editingId);
        await updateProduct(editingId, {
          ...payload,
          image:
            existing && existing.category === productForm.category
              ? existing.image
              : CATEGORY_IMAGES[productForm.category],
        });
        showToast(`Updated "${payload.name}"!`);
      } else {
        await addProduct(payload);
        showToast(`Added "${payload.name}" to the catalog!`);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err.message || 'Failed to save product.', 'error');
    }
  };

  const handleDelete = async (product) => {
    try {
      await deleteProduct(product.id);
      showToast(`Deleted "${product.name}".`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete product.', 'error');
    }
  };

  const handleAdjustStock = async (productId, delta) => {
    try {
      await adjustStock(productId, delta);
      showToast('Stock updated in PostgreSQL.');
    } catch (err) {
      showToast(err.message || 'Failed to update stock.', 'error');
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await updateOrderStatus(orderId, nextStatus);
      await loadAdminExtras();
      showToast(`Order ${orderId} updated to ${nextStatus}.`);
    } catch (err) {
      showToast(err.message || 'Failed to update order status.', 'error');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshProducts(), refreshOrders(), loadAdminExtras()]);
      showToast('Admin dashboard refreshed from PostgreSQL.', 'info');
    } catch (err) {
      showToast(err.message || 'Refresh failed.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  if (authLoading) {
    return (
      <div className="container section">
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <p className="text-secondary">Checking admin credentials...</p>
        </div>
      </div>
    );
  }

  if (!isLiveAdmin) {
    return (
      <div className="container section">
        <EmptyState
          icon={Lock}
          title="Admin Access Required"
          description={
            hasBackendSession
              ? 'Your current account does not have ADMIN privileges. Sign in with a PawMart ADMIN account to manage PostgreSQL products, orders, customers, and inquiries.'
              : 'Sign in with a PawMart ADMIN account to access the live PostgreSQL Admin Dashboard.'
          }
          action={
            <div className="flex-gap" style={{ justifyContent: 'center' }}>
              <Link to="/login" className="btn btn-primary">
                Go to Login
              </Link>
              <Link to="/" className="btn btn-outline">
                Back to Store
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <section className="page-header">
        <div className="container flex-between">
          <div>
            <Breadcrumb items={[{ label: 'Admin Dashboard' }]} />
            <h1>Admin Dashboard</h1>
            <p>Manage live PawMart products, inventory, orders, customers, and contact inquiries.</p>
          </div>
          <div className="flex-gap">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={15} /> {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              <Plus size={17} /> Add Product
            </button>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        <div className="demo-notice info mb-3">
          <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Connected to PostgreSQL (ADMIN):</strong> Product changes, stock updates, order status updates, customers, and messages are backed directly by Spring Boot + PostgreSQL.
          </span>
        </div>

        {/* Summary Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--coral-soft)', color: 'var(--coral)' }}>
              <Package size={24} />
            </div>
            <div>
              <div className="stat-label">Total Products</div>
              <div className="stat-value">{products.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--sun-soft)', color: 'var(--sun-ink)' }}>
              <ShoppingCart size={24} />
            </div>
            <div>
              <div className="stat-label">Total Orders</div>
              <div className="stat-value">{orders.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--mint-soft)', color: 'var(--mint-ink)' }}>
              <Users size={24} />
            </div>
            <div>
              <div className="stat-label">Total Customers</div>
              <div className="stat-value">{customerList.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
              <IndianRupee size={24} />
            </div>
            <div>
              <div className="stat-label">Paid Revenue</div>
              <div className="stat-value">{formatINR(totalRevenue)}</div>
            </div>
          </div>
        </div>

        <div className="dashboard-layout">
          <aside className="dashboard-nav">
            <button
              type="button"
              className={`dashboard-nav-btn${tab === 'overview' ? ' active' : ''}`}
              onClick={() => setTab('overview')}
            >
              <LayoutDashboard size={18} /> Overview
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${tab === 'products' ? ' active' : ''}`}
              onClick={() => setTab('products')}
            >
              <Package size={18} /> Products &amp; Stock
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${tab === 'orders' ? ' active' : ''}`}
              onClick={() => setTab('orders')}
            >
              <ShoppingCart size={18} /> Orders ({orders.length})
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${tab === 'customers' ? ' active' : ''}`}
              onClick={() => setTab('customers')}
            >
              <Users size={18} /> Customers ({customerList.length})
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${tab === 'messages' ? ' active' : ''}`}
              onClick={() => setTab('messages')}
            >
              <Mail size={18} /> Messages ({contactMessages.length})
            </button>
          </aside>

          <div>
            {tab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="card card-padded">
                  <div className="flex-between mb-2">
                    <h3>Recent Orders</h3>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setTab('orders')}
                    >
                      Manage All Orders
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Date</th>
                          <th>Total</th>
                          <th>Payment</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.slice(0, 5).map((order) => {
                          const payStatus = String(order.paymentStatus || 'UNPAID').toUpperCase();
                          return (
                            <tr
                              key={order.id}
                              className="admin-order-row"
                              onClick={() => setSelectedOrderId(order.id)}
                            >
                              <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  className="admin-order-link"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedOrderId(order.id);
                                  }}
                                >
                                  {order.id}
                                </button>
                              </td>
                              <td>{order.customerName}</td>
                              <td>{order.createdAt}</td>
                              <td style={{ fontWeight: 700 }}>{formatINR(order.total)}</td>
                              <td>
                                <span className={`badge ${PAYMENT_STATUS_BADGE[payStatus] || 'badge-sun-soft'}`}>
                                  {payStatus}
                                </span>
                              </td>
                              <td>
                                <span className={`badge ${STATUS_BADGE[order.status] || 'badge-sun'}`}>
                                  {order.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card card-padded">
                  <div className="flex-between mb-2">
                    <h3>Inventory Watch ({lowStockCount} low stock)</h3>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setTab('products')}
                    >
                      Manage Inventory
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Category</th>
                          <th>Stock</th>
                          <th>Quick Adjust</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...products]
                          .sort((a, b) => a.stock - b.stock)
                          .slice(0, 5)
                          .map((p) => (
                            <tr key={p.id}>
                              <td>
                                <div className="table-product-cell">
                                  <img src={p.image} alt={p.name} />
                                  <span style={{ fontWeight: 600 }}>{p.name}</span>
                                </div>
                              </td>
                              <td>{p.categoryLabel}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    p.stock <= 0
                                      ? 'badge-danger'
                                      : p.stock <= 10
                                        ? 'badge-warning'
                                        : 'badge-success'
                                  }`}
                                >
                                  {p.stock} units
                                </span>
                              </td>
                              <td>
                                <div className="flex-gap">
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    style={{ padding: '5px 10px' }}
                                    onClick={() => handleAdjustStock(p.id, -1)}
                                    aria-label={`Decrease stock for ${p.name}`}
                                  >
                                    <Minus size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-mint btn-sm"
                                    style={{ padding: '5px 10px' }}
                                    onClick={() => handleAdjustStock(p.id, 5)}
                                    aria-label={`Add 5 stock for ${p.name}`}
                                  >
                                    +5
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {tab === 'products' && (
              <div className="card card-padded">
                <div className="flex-between mb-3">
                  <div>
                    <h2>Product &amp; Inventory Management</h2>
                    <p className="text-muted">Add, edit, delete, or restock products instantly.</p>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                    <Plus size={15} /> Add Product
                  </button>
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id}>
                          <td>
                            <div className="table-product-cell">
                              <img src={product.image} alt={product.name} />
                              <div>
                                <div style={{ fontWeight: 700 }}>{product.name}</div>
                                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                  {product.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{product.categoryLabel}</td>
                          <td>
                            <div style={{ fontWeight: 700 }}>
                              {formatINR(product.discountPrice ?? product.price)}
                            </div>
                            {product.discountPrice && (
                              <div className="price-original">{formatINR(product.price)}</div>
                            )}
                          </td>
                          <td>
                            <div className="flex-gap" style={{ flexWrap: 'nowrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '4px 8px' }}
                                onClick={() => handleAdjustStock(product.id, -1)}
                                aria-label="Decrease stock"
                              >
                                <Minus size={12} />
                              </button>
                              <span
                                style={{
                                  minWidth: 28,
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  color: product.stock <= 10 ? 'var(--danger)' : 'var(--ink)',
                                }}
                              >
                                {product.stock}
                              </span>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '4px 8px' }}
                                onClick={() => handleAdjustStock(product.id, 1)}
                                aria-label="Increase stock"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>
                          <td>
                            <div className="flex-gap" style={{ flexWrap: 'nowrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => openEditModal(product)}
                                aria-label={`Edit ${product.name}`}
                              >
                                <Pencil size={14} /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDelete(product)}
                                aria-label={`Delete ${product.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div className="card card-padded">
                <h2 className="mb-1">Order Management</h2>
                <p className="text-muted mb-3">
                  Click any order row or Order ID to view full order details. Update fulfillment status directly in PostgreSQL.
                </p>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Reference</th>
                        <th>Status</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => {
                        const payStatus = String(order.paymentStatus || 'UNPAID').toUpperCase();
                        return (
                          <tr
                            key={order.id}
                            className="admin-order-row"
                            onClick={() => setSelectedOrderId(order.id)}
                          >
                            <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                              <button
                                type="button"
                                className="admin-order-link"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedOrderId(order.id);
                                }}
                                aria-label={`View details for order ${order.id}`}
                              >
                                {order.id}
                              </button>
                            </td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{order.customerName}</div>
                              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                {order.email}
                              </div>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>{order.createdAt}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {order.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                            </td>
                            <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                              {formatINR(order.total)}
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  PAYMENT_STATUS_BADGE[payStatus] || 'badge-sun-soft'
                                }`}
                              >
                                {payStatus}
                              </span>
                              <div
                                className="text-muted"
                                style={{ fontSize: '0.75rem', marginTop: 4 }}
                              >
                                {order.paymentMethod || '—'}
                              </div>
                            </td>
                            <td>
                              {order.razorpayPaymentId || order.razorpayOrderId ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  {order.razorpayPaymentId && (
                                    <code style={{ fontSize: '0.76rem' }}>
                                      {order.razorpayPaymentId}
                                    </code>
                                  )}
                                  {order.razorpayOrderId && (
                                    <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                                      {order.razorpayOrderId}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <select
                                className="form-select"
                                style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem', fontWeight: 600 }}
                                value={order.status}
                                onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                aria-label={`Status for order ${order.id}`}
                              >
                                {ORDER_STATUSES.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ whiteSpace: 'nowrap' }}
                                onClick={() => setSelectedOrderId(order.id)}
                                aria-label={`Open order ${order.id} details`}
                              >
                                <Eye size={14} /> View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'customers' && (
              <div className="card card-padded">
                <h2 className="mb-1">Customer Directory</h2>
                <p className="text-muted mb-3">
                  {isLiveAdmin
                    ? 'Live CUSTOMER accounts fetched securely from PostgreSQL (passwords never exposed).'
                    : 'Sign in with a real ADMIN account to view the PostgreSQL customer directory.'}
                </p>

                {customersError && (
                  <div className="demo-notice mb-2" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
                    {customersError}
                  </div>
                )}

                {customerList.length === 0 ? (
                  <p className="text-muted">No customer accounts found.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th>Contact</th>
                          <th>Pet</th>
                          <th>Joined</th>
                          <th>Orders</th>
                          <th>Spent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerList.map((customer) => {
                          const joined = customer.createdAt
                            ? String(customer.createdAt).slice(0, 10)
                            : customer.joinedAt || '—';
                          const orderCount =
                            customer.orderCount !== undefined
                              ? customer.orderCount
                              : orders.filter(
                                  (o) =>
                                    o.userId === customer.id ||
                                    o.email.toLowerCase() === customer.email.toLowerCase()
                                ).length;
                          const spent =
                            customer.totalSpent !== undefined
                              ? Number(customer.totalSpent)
                              : orders
                                  .filter(
                                    (o) =>
                                      (o.userId === customer.id ||
                                        o.email.toLowerCase() === customer.email.toLowerCase()) &&
                                      String(o.paymentStatus || '').toUpperCase() === 'PAID' &&
                                      o.status !== 'Cancelled'
                                  )
                                  .reduce((s, o) => s + Number(o.total || 0), 0);
                          return (
                            <tr key={customer.id}>
                              <td style={{ fontWeight: 700 }}>{customer.name}</td>
                              <td>
                                <div>{customer.email}</div>
                                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                  {customer.phone || '—'}
                                </div>
                              </td>
                              <td>{customer.petName || '—'}</td>
                              <td>{joined}</td>
                              <td>{orderCount}</td>
                              <td style={{ fontWeight: 700 }}>{formatINR(spent)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'messages' && (
              <div className="card card-padded">
                <h2 className="mb-1">Contact Inquiries</h2>
                <p className="text-muted mb-3">
                  {isLiveAdmin
                    ? 'Customer messages submitted via the Contact Us page (stored in PostgreSQL).'
                    : 'Sign in with a real ADMIN account to view submitted inquiries.'}
                </p>

                {messagesError && (
                  <div className="demo-notice mb-2" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
                    {messagesError}
                  </div>
                )}

                {contactMessages.length === 0 ? (
                  <p className="text-muted">No contact messages yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>From</th>
                          <th>Subject</th>
                          <th>Message</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contactMessages.map((msg) => (
                          <tr key={msg.id}>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {msg.createdAt ? String(msg.createdAt).slice(0, 10) : '—'}
                            </td>
                            <td>
                              <div style={{ fontWeight: 700 }}>{msg.name}</div>
                              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                {msg.email}
                              </div>
                            </td>
                            <td>
                              <span className="badge badge-mint-soft">{msg.subject}</span>
                            </td>
                            <td style={{ maxWidth: 320 }}>{msg.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (() => {
        const payStatus = String(selectedOrder.paymentStatus || 'UNPAID').toUpperCase();
        return (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-modal-title"
            onClick={() => setSelectedOrderId(null)}
          >
            <div
              className="modal-card"
              style={{ maxWidth: 720 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h2 id="order-details-modal-title" style={{ marginBottom: 4 }}>
                    Order {selectedOrder.id}
                  </h2>
                  <div className="text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem' }}>
                    <Calendar size={14} /> Placed on {selectedOrder.createdAt}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedOrderId(null)}
                  aria-label="Close order details modal"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-gap mb-3" style={{ flexWrap: 'wrap' }}>
                <span className={`badge ${STATUS_BADGE[selectedOrder.status] || 'badge-sun'}`}>
                  Fulfillment: {selectedOrder.status}
                </span>
                <span className={`badge ${PAYMENT_STATUS_BADGE[payStatus] || 'badge-sun-soft'}`}>
                  Payment: {payStatus}
                </span>
                <span className="badge badge-mint-soft">
                  {selectedOrder.paymentMethod || 'LEGACY'}
                </span>
              </div>

              <div className="form-row mb-3">
                <div style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-md)' }}>
                  <div className="flex-gap mb-1" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                    <Users size={15} color="#2EC4B6" /> Customer
                  </div>
                  <div style={{ fontWeight: 700 }}>{selectedOrder.customerName}</div>
                  <div className="text-secondary" style={{ fontSize: '0.86rem' }}>
                    {selectedOrder.email}
                  </div>
                  {selectedOrder.phone && (
                    <div className="text-muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                      {selectedOrder.phone}
                    </div>
                  )}
                </div>

                <div style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-md)' }}>
                  <div className="flex-gap mb-1" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                    <MapPin size={15} color="#FF6B6B" /> Delivery Address
                  </div>
                  <p className="text-secondary" style={{ fontSize: '0.86rem', margin: 0 }}>
                    {selectedOrder.address || '—'}
                  </p>
                  <p className="text-muted mt-1" style={{ fontSize: '0.82rem', marginBottom: 0 }}>
                    <strong>Delivery Notes:</strong>{' '}
                    {selectedOrder.deliveryNotes || 'No delivery notes provided.'}
                  </p>
                </div>
              </div>

              <div style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-md)', marginBottom: 20 }}>
                <div className="flex-gap mb-1" style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                  <CreditCard size={15} color="#6B4A00" /> Payment Details
                </div>
                <div className="summary-row" style={{ padding: '4px 0' }}>
                  <span>Payment Status</span>
                  <strong>{payStatus}</strong>
                </div>
                <div className="summary-row" style={{ padding: '4px 0' }}>
                  <span>Payment Method</span>
                  <strong>{selectedOrder.paymentMethod || 'LEGACY'}</strong>
                </div>
                <div className="summary-row" style={{ padding: '4px 0' }}>
                  <span>Razorpay Payment ID</span>
                  <span>
                    {selectedOrder.razorpayPaymentId ? (
                      <code>{selectedOrder.razorpayPaymentId}</code>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
                <div className="summary-row" style={{ padding: '4px 0' }}>
                  <span>Razorpay Order ID</span>
                  <span>
                    {selectedOrder.razorpayOrderId ? (
                      <code>{selectedOrder.razorpayOrderId}</code>
                    ) : (
                      '—'
                    )}
                  </span>
                </div>
              </div>

              <h3 className="mb-2">Ordered Products ({selectedOrder.items.length})</h3>
              <div className="table-wrap mb-2">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th style={{ textAlign: 'right' }}>Unit Price</th>
                      <th style={{ textAlign: 'center' }}>Qty</th>
                      <th style={{ textAlign: 'right' }}>Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`}>
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {formatINR(item.price)}
                        </td>
                        <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {formatINR(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginBottom: 20 }}>
                <div className="summary-row">
                  <span>Subtotal</span>
                  <strong>{formatINR(selectedOrder.subtotal)}</strong>
                </div>
                {Number(selectedOrder.discountAmount || 0) > 0 && (
                  <div className="summary-row" style={{ color: 'var(--success)' }}>
                    <span>Promo Discount{selectedOrder.promoCode ? ` (${selectedOrder.promoCode})` : ''}</span>
                    <strong>− {formatINR(selectedOrder.discountAmount)}</strong>
                  </div>
                )}
                <div className="summary-row">
                  <span>Delivery Charges</span>
                  <strong>
                    {Number(selectedOrder.deliveryFee) === 0
                      ? 'FREE'
                      : formatINR(selectedOrder.deliveryFee)}
                  </strong>
                </div>
                <div className="summary-row total">
                  <span>Total Amount</span>
                  <span>{formatINR(selectedOrder.total)}</span>
                </div>
              </div>

              <div className="flex-between" style={{ gap: 12, flexWrap: 'wrap' }}>
                <div className="flex-gap">
                  <label htmlFor="modal-order-status" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    Fulfillment Status:
                  </label>
                  <select
                    id="modal-order-status"
                    className="form-select"
                    style={{ width: 'auto', padding: '7px 10px', fontSize: '0.86rem', fontWeight: 600 }}
                    value={selectedOrder.status}
                    onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                  >
                    {ORDER_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSelectedOrderId(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="product-modal-title">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="prod-name">Product Name *</label>
                <input
                  id="prod-name"
                  type="text"
                  className={`form-input${formErrors.name ? ' error' : ''}`}
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Mango & Coconut Crunchy Treats (250g)"
                />
                {formErrors.name && <span className="form-error">{formErrors.name}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="prod-category">Category</label>
                  <select
                    id="prod-category"
                    className="form-select"
                    value={productForm.category}
                    onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prod-sku">SKU (Optional)</label>
                  <input
                    id="prod-sku"
                    type="text"
                    className="form-input"
                    value={productForm.sku}
                    onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="PM-TR-099"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="prod-price">Regular Price (₹) *</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="1"
                    className={`form-input${formErrors.price ? ' error' : ''}`}
                    value={productForm.price}
                    onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="999"
                  />
                  {formErrors.price && <span className="form-error">{formErrors.price}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prod-discount">Discount Price (₹)</label>
                  <input
                    id="prod-discount"
                    type="number"
                    min="1"
                    className={`form-input${formErrors.discountPrice ? ' error' : ''}`}
                    value={productForm.discountPrice}
                    onChange={(e) => setProductForm((p) => ({ ...p, discountPrice: e.target.value }))}
                    placeholder="Optional sale price"
                  />
                  {formErrors.discountPrice && (
                    <span className="form-error">{formErrors.discountPrice}</span>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ maxWidth: 200 }}>
                <label className="form-label" htmlFor="prod-stock">Stock Quantity *</label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  className={`form-input${formErrors.stock ? ' error' : ''}`}
                  value={productForm.stock}
                  onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                />
                {formErrors.stock && <span className="form-error">{formErrors.stock}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prod-desc">Description</label>
                <textarea
                  id="prod-desc"
                  className="form-textarea"
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe ingredients, size, or why dogs love it..."
                />
              </div>

              <div className="flex-gap mb-3">
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={productForm.isBestSeller}
                    onChange={(e) => setProductForm((p) => ({ ...p, isBestSeller: e.target.checked }))}
                    style={{ width: 17, height: 17, accentColor: 'var(--coral)' }}
                  />
                  Best Seller
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) => setProductForm((p) => ({ ...p, isNewArrival: e.target.checked }))}
                    style={{ width: 17, height: 17, accentColor: 'var(--mint)' }}
                  />
                  New Arrival
                </label>
              </div>

              <div className="flex-gap" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
