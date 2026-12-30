import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_PRODUCTS, resolveProductImage } from '../data/products';
import { DEMO_ORDERS } from '../data/demoOrders';
import { CATEGORIES } from '../data/categories';
import {
  API_CONFIG,
  createOrderApi,
  createProductApi,
  deleteProductApi,
  fetchAdminOrdersApi,
  fetchCategoriesApi,
  fetchMyOrdersApi,
  fetchProductsApi,
  updateOrderStatusApi,
  updateProductApi,
} from '../services/api';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);
const PRODUCTS_KEY = 'pawmart_demo_products_v1';
const ORDERS_KEY = 'pawmart_demo_orders_v1';

const STATUS_FROM_BACKEND = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const STATUS_TO_BACKEND = {
  Pending: 'PENDING',
  Processing: 'PROCESSING',
  Shipped: 'SHIPPED',
  Delivered: 'DELIVERED',
  Cancelled: 'CANCELLED',
};

function mapBackendProduct(p, index, total) {
  return {
    id: String(p.id),
    backendId: p.id,
    sku: `PM-${String(p.id).padStart(3, '0')}`,
    name: p.name,
    category: p.categorySlug,
    categoryId: p.categoryId,
    categoryLabel: p.categoryName,
    price: Number(p.price),
    discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
    rating: Number(p.rating ?? 4.8),
    reviewCount: 120 + (Number(p.id) * 17) % 180,
    stock: Number(p.stockQuantity ?? 0),
    isBestSeller: Number(p.rating ?? 0) >= 4.8 || index < 8,
    isNewArrival: index >= Math.max(0, total - 4),
    image: resolveProductImage(p.imageUrl, p.categorySlug),
    imageUrl: p.imageUrl,
    description: p.description || 'Thoughtfully curated PawMart product for happy, healthy dogs.',
    highlights: [
      'PawMart quality checked',
      'Pet-safe ingredients & materials',
      'Fast doorstep shipping across India',
      'Easy 7-day returns',
    ],
    createdAt: p.createdAt ? String(p.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

function mapBackendOrder(order) {
  return {
    id: order.orderNumber || String(order.id),
    backendId: order.id,
    userId: String(order.customerId),
    customerName: order.customerName,
    email: order.customerEmail,
    phone: order.deliveryAddress?.phone || '',
    address: order.deliverySnapshot || '',
    deliveryNotes: order.deliveryNotes || null,
    createdAt: order.createdAt ? String(order.createdAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
    status: STATUS_FROM_BACKEND[order.status] || order.status,
    paymentStatus: order.paymentStatus || 'UNPAID',
    paymentMethod:
      order.paymentMethod === 'RAZORPAY_TEST'
        ? 'Razorpay (Test Mode)'
        : order.paymentMethod || 'LEGACY',
    razorpayOrderId: order.razorpayOrderId || null,
    razorpayPaymentId: order.razorpayPaymentId || null,
    subtotal: Number(order.subtotal),
    promoCode: order.promoCode || null,
    discountAmount: Number(order.discountAmount || 0),
    deliveryFee: Number(order.deliveryFee),
    total: Number(order.totalAmount),
    items: (order.items || []).map((item) => ({
      productId: String(item.productId),
      name: item.productName,
      price: Number(item.unitPrice),
      quantity: item.quantity,
    })),
  };
}

export function StoreProvider({ children }) {
  const { currentUser, hasBackendSession } = useAuth();
  const [backendConnected, setBackendConnected] = useState(false);
  const [categories, setCategories] = useState(CATEGORIES);

  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(PRODUCTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const imageMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p.image]));
        return parsed.map((item) => ({
          ...item,
          image: imageMap.get(item.id) || item.image || INITIAL_PRODUCTS[0].image,
        }));
      }
      return INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem(ORDERS_KEY);
      return saved ? JSON.parse(saved) : DEMO_ORDERS;
    } catch {
      return DEMO_ORDERS;
    }
  });
  const [ordersLoading, setOrdersLoading] = useState(false);

  const refreshProducts = useCallback(async () => {
    if (!API_CONFIG.useBackend) return;
    try {
      const [remoteCats, remoteProducts] = await Promise.all([
        fetchCategoriesApi(),
        fetchProductsApi(),
      ]);
      if (Array.isArray(remoteCats) && remoteCats.length > 0) {
        setCategories(
          remoteCats.map((c, idx) => ({
            id: String(c.id),
            backendId: c.id,
            slug: c.slug,
            name: c.name,
            description: c.description || '',
            accent: CATEGORIES[idx % CATEGORIES.length].accent,
            badgeColor: CATEGORIES[idx % CATEGORIES.length].badgeColor,
          }))
        );
      }
      if (Array.isArray(remoteProducts)) {
        setProducts(
          remoteProducts.map((p, idx) => mapBackendProduct(p, idx, remoteProducts.length))
        );
        setBackendConnected(true);
      }
    } catch {
      setBackendConnected(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!API_CONFIG.useBackend || !hasBackendSession) return;
    setOrdersLoading(true);
    try {
      const remoteOrders =
        currentUser?.role === 'ADMIN'
          ? await fetchAdminOrdersApi()
          : await fetchMyOrdersApi();
      if (Array.isArray(remoteOrders)) {
        setOrders(remoteOrders.map(mapBackendOrder));
      }
    } catch {
      // Keep existing orders if token lacks access or backend offline
    } finally {
      setOrdersLoading(false);
    }
  }, [hasBackendSession, currentUser?.role]);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    if (hasBackendSession) {
      refreshOrders();
    }
  }, [hasBackendSession, refreshOrders]);

  useEffect(() => {
    if (!backendConnected) {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    }
  }, [products, backendConnected]);

  useEffect(() => {
    if (!hasBackendSession) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    }
  }, [orders, hasBackendSession]);

  const resolveCategoryId = (categorySlug) => {
    const match = categories.find((c) => c.slug === categorySlug);
    return match?.backendId || Number(match?.id) || 1;
  };

  const addProduct = async (data) => {
    if (backendConnected && hasBackendSession && currentUser?.role === 'ADMIN') {
      const created = await createProductApi({
        name: data.name,
        description: data.description,
        price: Number(data.price),
        discountPrice: data.discountPrice ? Number(data.discountPrice) : null,
        imageUrl: data.imageUrl || null,
        categoryId: resolveCategoryId(data.category),
        stockQuantity: Number(data.stock),
        rating: Number(data.rating) || 4.8,
        active: true,
      });
      await refreshProducts();
      return mapBackendProduct(created, 0, products.length + 1);
    }

    const id = `pm-${String(Date.now()).slice(-6)}`;
    const newProduct = {
      ...data,
      id,
      sku: data.sku || `PM-NW-${id.slice(-3)}`,
      rating: Number(data.rating) || 4.8,
      reviewCount: Number(data.reviewCount) || 12,
      price: Number(data.price),
      discountPrice: data.discountPrice ? Number(data.discountPrice) : null,
      stock: Number(data.stock),
      highlights:
        Array.isArray(data.highlights) && data.highlights.length > 0
          ? data.highlights
          : ['PawMart quality checked', 'Pet-safe materials', 'Fast doorstep shipping'],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setProducts((prev) => [newProduct, ...prev]);
    return newProduct;
  };

  const updateProduct = async (id, updates) => {
    const existing = products.find((p) => p.id === id);
    if (backendConnected && hasBackendSession && currentUser?.role === 'ADMIN' && existing?.backendId) {
      await updateProductApi(existing.backendId, {
        name: updates.name ?? existing.name,
        description: updates.description ?? existing.description,
        price: Number(updates.price ?? existing.price),
        discountPrice:
          updates.discountPrice === '' || updates.discountPrice === null
            ? null
            : Number(updates.discountPrice ?? existing.discountPrice) || null,
        imageUrl: existing.imageUrl || null,
        categoryId: resolveCategoryId(updates.category ?? existing.category),
        stockQuantity: Number(updates.stock ?? existing.stock),
        rating: Number(existing.rating ?? 4.8),
        active: true,
      });
      await refreshProducts();
      return;
    }

    setProducts((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...updates,
              price: updates.price !== undefined ? Number(updates.price) : item.price,
              discountPrice:
                updates.discountPrice === '' || updates.discountPrice === null
                  ? null
                  : updates.discountPrice !== undefined
                    ? Number(updates.discountPrice)
                    : item.discountPrice,
              stock: updates.stock !== undefined ? Number(updates.stock) : item.stock,
            }
          : item
      )
    );
  };

  const deleteProduct = async (id) => {
    const existing = products.find((p) => p.id === id);
    if (backendConnected && hasBackendSession && currentUser?.role === 'ADMIN' && existing?.backendId) {
      await deleteProductApi(existing.backendId);
      await refreshProducts();
      return;
    }
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  const adjustStock = async (id, delta) => {
    const existing = products.find((p) => p.id === id);
    if (!existing) return;
    const nextStock = Math.max(0, Number(existing.stock) + delta);
    await updateProduct(id, { stock: nextStock });
  };

  const placeOrder = async ({
    userId,
    customerName,
    email,
    phone,
    address,
    addressId,
    deliveryDetails,
    deliveryNotes,
    items,
    subtotal,
    promoCode,
    promoDiscount = 0,
    deliveryFee,
    total,
  }) => {
    if (backendConnected && hasBackendSession && (addressId || deliveryDetails)) {
      const trimmedNotes = deliveryNotes ? String(deliveryNotes).trim() : '';
      const orderPayload = addressId
        ? {
            addressId: Number(addressId),
            ...(promoCode ? { promoCode } : {}),
            ...(trimmedNotes ? { deliveryNotes: trimmedNotes } : {}),
          }
        : {
            deliveryAddress: {
              fullName: deliveryDetails.fullName,
              phone: deliveryDetails.phone,
              streetAddress: deliveryDetails.addressLine,
              city: deliveryDetails.city,
              state: deliveryDetails.state,
              pincode: deliveryDetails.pincode,
              label: 'Home',
            },
            ...(promoCode ? { promoCode } : {}),
            ...(trimmedNotes ? { deliveryNotes: trimmedNotes } : {}),
          };
      const created = await createOrderApi(orderPayload);
      const mapped = mapBackendOrder(created);
      setOrders((prev) => [mapped, ...prev]);
      await refreshProducts();
      return mapped;
    }

    const orderNumber = Math.floor(1055 + Math.random() * 8900);
    const newOrder = {
      id: `PM-2026-${orderNumber}`,
      userId: userId || 'guest',
      customerName,
      email,
      phone,
      address,
      deliveryNotes: deliveryNotes ? String(deliveryNotes).trim() : null,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'Pending',
      paymentMethod: 'Demo Order (No Real Payment)',
      subtotal,
      promoCode: promoCode || null,
      discountAmount: Number(promoDiscount || 0),
      deliveryFee,
      total,
      items: items.map((item) => ({
        productId: item.id,
        name: item.name,
        price: item.discountPrice ?? item.price,
        quantity: item.quantity,
      })),
    };

    setProducts((prev) =>
      prev.map((product) => {
        const bought = items.find((i) => i.id === product.id);
        if (!bought) return product;
        return { ...product, stock: Math.max(0, product.stock - bought.quantity) };
      })
    );
    setOrders((prev) => [newOrder, ...prev]);
    return newOrder;
  };

  const updateOrderStatus = async (orderId, nextStatus) => {
    const existing = orders.find((o) => o.id === orderId);
    if (backendConnected && hasBackendSession && currentUser?.role === 'ADMIN' && existing?.backendId) {
      const enumStatus = STATUS_TO_BACKEND[nextStatus] || nextStatus.toUpperCase();
      await updateOrderStatusApi(existing.backendId, enumStatus);
      await refreshOrders();
      return;
    }
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status: nextStatus } : order))
    );
  };

  const recordVerifiedBackendOrder = useCallback(async (backendOrder) => {
    const mapped = mapBackendOrder(backendOrder);
    setOrders((prev) => {
      const rest = prev.filter((o) => o.id !== mapped.id);
      return [mapped, ...rest];
    });
    await refreshProducts();
    return mapped;
  }, [refreshProducts]);

  const resetDemoData = () => {
    setProducts(INITIAL_PRODUCTS);
    setOrders(DEMO_ORDERS);
    localStorage.removeItem(PRODUCTS_KEY);
    localStorage.removeItem(ORDERS_KEY);
    refreshProducts();
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        orders,
        ordersLoading,
        backendConnected,
        refreshProducts,
        refreshOrders,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        placeOrder,
        recordVerifiedBackendOrder,
        updateOrderStatus,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
