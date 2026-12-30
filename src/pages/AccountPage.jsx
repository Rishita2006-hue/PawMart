import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  MapPin,
  Package,
  Heart,
  LogOut,
  Plus,
  Trash2,
  ShieldCheck,
  Save,
  Pencil,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../services/api';
import Breadcrumb from '../components/Breadcrumb';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';

const STATUS_BADGE = {
  Delivered: 'badge-success',
  Shipped: 'badge-info',
  Processing: 'badge-sun',
  Pending: 'badge-warning',
  Cancelled: 'badge-danger',
};

const EMPTY_ADDRESS = {
  label: 'Home',
  fullName: '',
  phone: '',
  streetAddress: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
};

export default function AccountPage() {
  const {
    currentUser,
    addresses,
    isAuthenticated,
    authLoading,
    authError,
    logout,
    updateProfile,
    addAddress,
    updateAddress,
    removeAddress,
  } = useAuth();
  const { orders, products } = useStore();
  const { wishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'profile';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) setActiveTab(tabParam);
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    petName: '',
  });

  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        petName: currentUser.petName || '',
      });
      setAddressForm((prev) => ({
        ...prev,
        fullName: prev.fullName || currentUser.name || '',
        phone: prev.phone || currentUser.phone || '',
      }));
    }
  }, [currentUser]);

  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);

  const wishlistedProducts = products.filter((p) => wishlist.includes(String(p.id)));
  const myOrders = currentUser
    ? orders.filter(
        (o) =>
          o.userId === currentUser.id ||
          o.email.toLowerCase() === currentUser.email.toLowerCase()
      )
    : [];

  if (authLoading) {
    return (
      <div className="container section">
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <p className="text-secondary">Loading your PawMart account from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container section">
        <EmptyState
          icon={activeTab === 'wishlist' ? Heart : User}
          title={activeTab === 'wishlist' ? 'Sign in to view your wishlist' : 'Sign in to view your account'}
          description={
            authError ||
            'Access your profile details, saved delivery addresses, order history, and private wishlist stored securely in PostgreSQL.'
          }
          action={
            <div className="flex-gap" style={{ justifyContent: 'center' }}>
              <Link to="/login" className="btn btn-primary">
                Go to Login
              </Link>
              <Link to="/register" className="btn btn-outline">
                Create Account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        petName: profileForm.petName.trim(),
      });
      showToast('Profile saved to PostgreSQL!');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const startEditAddress = (addr) => {
    setEditingAddressId(addr.backendId || addr.id);
    setAddressForm({
      label: addr.label || 'Home',
      fullName: addr.fullName || '',
      phone: addr.phone || '',
      streetAddress: addr.streetAddress || addr.line1 || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      isDefault: Boolean(addr.isDefault),
    });
  };

  const cancelEditAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS,
      fullName: currentUser.name || '',
      phone: currentUser.phone || '',
    });
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (
      !addressForm.fullName.trim() ||
      !addressForm.phone.trim() ||
      !addressForm.streetAddress.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !/^\d{6}$/.test(addressForm.pincode.trim())
    ) {
      showToast('Please fill all required fields and a valid 6-digit pincode.', 'error');
      return;
    }

    setSavingAddress(true);
    try {
      if (editingAddressId) {
        await updateAddress(editingAddressId, addressForm);
        showToast('Address updated in PostgreSQL!');
      } else {
        await addAddress(addressForm);
        showToast('Address saved to PostgreSQL!');
      }
      cancelEditAddress();
    } catch (err) {
      showToast(err.message || 'Could not save address.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addr) => {
    try {
      await removeAddress(addr.backendId || addr.id);
      if (editingAddressId === (addr.backendId || addr.id)) {
        cancelEditAddress();
      }
      showToast('Address deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete address.', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    showToast('You have been logged out.', 'info');
    navigate('/');
  };

  return (
    <div>
      <section className="page-header">
        <div className="container flex-between">
          <div>
            <Breadcrumb items={[{ label: 'My Account' }]} />
            <h1>Hi, {currentUser.name.split(' ')[0]}!</h1>
            <p>
              {currentUser.email}
              {currentUser.petName ? (
                <>
                  {' '}· Pet Buddy: <strong>{currentUser.petName}</strong>
                </>
              ) : null}
            </p>
          </div>
          {currentUser.role === 'ADMIN' && (
            <Link to="/admin" className="btn btn-mint">
              <ShieldCheck size={17} /> Open Admin Dashboard
            </Link>
          )}
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        <div className="dashboard-layout">
          <aside className="dashboard-nav">
            <button
              type="button"
              className={`dashboard-nav-btn${activeTab === 'profile' ? ' active' : ''}`}
              onClick={() => switchTab('profile')}
            >
              <User size={18} /> Profile Information
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${activeTab === 'addresses' ? ' active' : ''}`}
              onClick={() => switchTab('addresses')}
            >
              <MapPin size={18} /> Saved Addresses ({addresses.length})
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${activeTab === 'orders' ? ' active' : ''}`}
              onClick={() => switchTab('orders')}
            >
              <Package size={18} /> Order History ({myOrders.length})
            </button>
            <button
              type="button"
              className={`dashboard-nav-btn${activeTab === 'wishlist' ? ' active' : ''}`}
              onClick={() => switchTab('wishlist')}
            >
              <Heart size={18} /> My Wishlist ({wishlistedProducts.length})
            </button>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }} />
            <button
              type="button"
              className="dashboard-nav-btn"
              style={{ color: 'var(--danger)' }}
              onClick={handleLogout}
            >
              <LogOut size={18} /> Log Out
            </button>
          </aside>

          <div>
            {activeTab === 'profile' && (
              <div className="card card-padded">
                <h2 className="mb-1">Profile Information</h2>
                <p className="text-muted mb-3">
                  Your account profile is persisted securely in PostgreSQL.
                </p>

                <form onSubmit={handleSaveProfile}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="prof-name">Full Name</label>
                      <input
                        id="prof-name"
                        type="text"
                        className="form-input"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="prof-phone">Phone Number</label>
                      <input
                        id="prof-phone"
                        type="tel"
                        className="form-input"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="prof-email">Email Address</label>
                      <input
                        id="prof-email"
                        type="email"
                        className="form-input"
                        value={currentUser.email}
                        disabled
                        style={{ opacity: 0.7 }}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="prof-pet">Dog’s Name &amp; Breed</label>
                      <input
                        id="prof-pet"
                        type="text"
                        className="form-input"
                        value={profileForm.petName}
                        onChange={(e) => setProfileForm((p) => ({ ...p, petName: e.target.value }))}
                        placeholder="e.g., Muffin (Corgi)"
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                    <Save size={16} /> {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'addresses' && (
              <div>
                <div className="card card-padded mb-3">
                  <h2 className="mb-2">Saved Addresses</h2>
                  {addresses.length === 0 ? (
                    <p className="text-muted">No saved addresses yet. Add one below!</p>
                  ) : (
                    <div className="form-row">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          style={{
                            border: '1px solid var(--border-strong)',
                            borderRadius: 'var(--radius-md)',
                            padding: 18,
                            background: 'var(--bg-surface-soft)',
                          }}
                        >
                          <div className="flex-between mb-1">
                            <span className="badge badge-mint-soft">{addr.label}</span>
                            {addr.isDefault && <span className="badge badge-sun">Default</span>}
                          </div>
                          <div style={{ fontWeight: 700 }}>{addr.fullName}</div>
                          <p className="text-secondary" style={{ fontSize: '0.88rem', marginTop: 4 }}>
                            {addr.streetAddress || addr.line1}<br />
                            {addr.city}, {addr.state} — {addr.pincode}<br />
                            {addr.phone}
                          </p>
                          <div className="flex-gap mt-2">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => startEditAddress(addr)}
                            >
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteAddress(addr)}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card card-padded">
                  <div className="flex-between mb-2">
                    <h3>{editingAddressId ? 'Edit Address' : 'Add New Address'}</h3>
                    {editingAddressId && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={cancelEditAddress}>
                        <X size={15} /> Cancel Edit
                      </button>
                    )}
                  </div>
                  <form onSubmit={handleSaveAddress}>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Full Name *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={addressForm.fullName}
                          onChange={(e) => setAddressForm((p) => ({ ...p, fullName: e.target.value }))}
                          placeholder="Recipient name"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="addr-label">Label</label>
                        <input
                          id="addr-label"
                          type="text"
                          list="address-label-suggestions"
                          maxLength={40}
                          className="form-input"
                          value={addressForm.label}
                          onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))}
                          placeholder="Home, Office, Studio..."
                        />
                        <datalist id="address-label-suggestions">
                          <option value="Home" />
                          <option value="Office" />
                          <option value="Studio" />
                          <option value="Other" />
                        </datalist>
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Phone *</label>
                        <input
                          type="tel"
                          className="form-input"
                          value={addressForm.phone}
                          onChange={(e) => setAddressForm((p) => ({ ...p, phone: e.target.value }))}
                          placeholder="+91 98765 43210"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Pincode *</label>
                        <input
                          type="text"
                          maxLength={6}
                          className="form-input"
                          value={addressForm.pincode}
                          onChange={(e) => setAddressForm((p) => ({ ...p, pincode: e.target.value }))}
                          placeholder="560038"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Street Address *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={addressForm.streetAddress}
                        onChange={(e) => setAddressForm((p) => ({ ...p, streetAddress: e.target.value }))}
                        placeholder="House / Flat, Street, Area"
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">City *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={addressForm.city}
                          onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">State *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={addressForm.state}
                          onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))}
                        />
                      </div>
                    </div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600, marginBottom: 18 }}>
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        onChange={(e) => setAddressForm((p) => ({ ...p, isDefault: e.target.checked }))}
                        style={{ width: 17, height: 17, accentColor: 'var(--mint)' }}
                      />
                      Set as default delivery address
                    </label>
                    <div>
                      <button type="submit" className="btn btn-primary" disabled={savingAddress}>
                        {editingAddressId ? <Save size={16} /> : <Plus size={16} />}
                        {savingAddress
                          ? 'Saving...'
                          : editingAddressId
                            ? 'Update Address'
                            : 'Save Address'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="card card-padded">
                <div className="flex-between mb-3">
                  <h2>Order History</h2>
                  <Link to="/orders" className="btn btn-outline btn-sm">
                    Open Full Orders Page
                  </Link>
                </div>
                {myOrders.length === 0 ? (
                  <EmptyState
                    icon={Package}
                    title="No orders yet"
                    description="Place your first order to see its status here."
                    action={<Link to="/shop" className="btn btn-primary">Shop Now</Link>}
                  />
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myOrders.map((order) => (
                          <tr key={order.id}>
                            <td style={{ fontWeight: 700 }}>{order.id}</td>
                            <td>{order.createdAt}</td>
                            <td>{order.items.length} product(s)</td>
                            <td style={{ fontWeight: 700 }}>{formatINR(order.total)}</td>
                            <td>
                              <span className={`badge ${STATUS_BADGE[order.status] || 'badge-sun'}`}>
                                {order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div>
                <h2 className="mb-2">My Wishlist</h2>
                {wishlistedProducts.length === 0 ? (
                  <EmptyState
                    icon={Heart}
                    title="No wishlisted items yet"
                    description="Click the heart icon on products you love to save them privately to your account."
                    action={<Link to="/shop" className="btn btn-primary">Browse Shop</Link>}
                  />
                ) : (
                  <div className="products-grid three-col">
                    {wishlistedProducts.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
