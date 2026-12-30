import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  addCartItemApi,
  addToWishlistApi,
  calculateCartTotals,
  fetchCartApi,
  fetchWishlistApi,
  mergeCartApi,
  removeCartItemApi,
  removeFromWishlistApi,
  updateCartItemApi,
} from '../services/api';
import { resolveProductImage } from '../data/products';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'pawmart_guest_cart';

function mapBackendCartItems(remoteItems = []) {
  return remoteItems.map((item) => {
    const categorySlug = item.categoryName?.toLowerCase().replace(/\s+/g, '-') || 'dog-food';
    return {
      id: String(item.productId),
      cartItemId: item.id,
      name: item.productName,
      category: categorySlug,
      image: resolveProductImage(item.imageUrl, categorySlug),
      price: Number(item.price),
      discountPrice: item.discountPrice != null ? Number(item.discountPrice) : null,
      stock: Number(item.availableStock ?? 99),
      quantity: Number(item.quantity),
    };
  });
}

function readGuestCart() {
  try {
    const saved = localStorage.getItem(GUEST_CART_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { hasBackendSession } = useAuth();
  const prevAuthRef = useRef(hasBackendSession);

  const [items, setItems] = useState(() => (hasBackendSession ? [] : readGuestCart()));
  const [wishlist, setWishlist] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [cartError, setCartError] = useState('');

  // Persist ONLY guest cart in localStorage (before login)
  useEffect(() => {
    if (!hasBackendSession) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    }
  }, [items, hasBackendSession]);

  const syncWishlistFromBackend = useCallback(async () => {
    if (!hasBackendSession) {
      setWishlist([]);
      setWishlistItems([]);
      return;
    }
    const remote = await fetchWishlistApi();
    const list = Array.isArray(remote) ? remote : [];
    setWishlistItems(list);
    setWishlist(list.map((entry) => String(entry.productId)));
  }, [hasBackendSession]);

  const syncCartFromBackend = useCallback(async () => {
    if (!hasBackendSession) return;
    setCartError('');
    const guestItems = readGuestCart();
    const validGuestPayload = guestItems
      .filter((i) => !Number.isNaN(Number(i.id)) && Number(i.quantity) >= 1)
      .map((i) => ({ productId: Number(i.id), quantity: Number(i.quantity) }));

    let cart;
    if (validGuestPayload.length > 0) {
      // Merge guest items into server-side cart without duplicates, then clear guest storage
      cart = await mergeCartApi(validGuestPayload);
      localStorage.removeItem(GUEST_CART_KEY);
    } else {
      cart = await fetchCartApi();
    }
    setItems(mapBackendCartItems(cart?.items || []));
  }, [hasBackendSession]);

  useEffect(() => {
    if (hasBackendSession) {
      Promise.all([syncCartFromBackend(), syncWishlistFromBackend()]).catch((err) => {
        setCartError(err.message || 'Unable to sync cart or wishlist with server.');
      });
    } else if (prevAuthRef.current && !hasBackendSession) {
      // User just logged out: clear private cart & wishlist from state
      setItems([]);
      setWishlist([]);
      setWishlistItems([]);
      localStorage.removeItem(GUEST_CART_KEY);
    }
    prevAuthRef.current = hasBackendSession;
  }, [hasBackendSession, syncCartFromBackend, syncWishlistFromBackend]);

  const addToCart = async (product, quantity = 1) => {
    if (hasBackendSession) {
      const cart = await addCartItemApi(product.backendId || product.id, quantity);
      setItems(mapBackendCartItems(cart?.items || []));
      return;
    }

    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock || 99, existing.quantity + quantity);
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: nextQty } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          category: product.category,
          image: product.image,
          price: product.price,
          discountPrice: product.discountPrice,
          stock: product.stock,
          quantity: Math.min(product.stock || 99, quantity),
        },
      ];
    });
  };

  const updateQuantity = async (productId, nextQty) => {
    if (nextQty <= 0) {
      await removeFromCart(productId);
      return;
    }

    if (hasBackendSession) {
      const existing = items.find((i) => i.id === productId);
      if (!existing?.cartItemId) {
        throw new Error('Cart item is missing a server ID. Please refresh.');
      }
      const cart = await updateCartItemApi(existing.cartItemId, nextQty);
      setItems(mapBackendCartItems(cart?.items || []));
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === productId
          ? { ...item, quantity: Math.min(item.stock || 99, nextQty) }
          : item
      )
    );
  };

  const removeFromCart = async (productId) => {
    if (hasBackendSession) {
      const existing = items.find((i) => i.id === productId);
      if (!existing?.cartItemId) {
        throw new Error('Cart item is missing a server ID. Please refresh.');
      }
      const cart = await removeCartItemApi(existing.cartItemId);
      setItems(mapBackendCartItems(cart?.items || []));
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setItems([]);
    if (!hasBackendSession) {
      localStorage.removeItem(GUEST_CART_KEY);
    }
  };

  const toggleWishlist = async (productId) => {
    if (!hasBackendSession) {
      const err = new Error('Please sign in to save items to your private wishlist.');
      err.requiresAuth = true;
      throw err;
    }

    const idStr = String(productId);
    if (wishlist.includes(idStr)) {
      await removeFromWishlistApi(productId);
      setWishlist((prev) => prev.filter((id) => id !== idStr));
      setWishlistItems((prev) => prev.filter((entry) => String(entry.productId) !== idStr));
      return false;
    } else {
      const created = await addToWishlistApi(productId);
      setWishlist((prev) => [...prev, idStr]);
      setWishlistItems((prev) => [created, ...prev]);
      return true;
    }
  };

  const isWishlisted = (productId) => wishlist.includes(String(productId));

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totals = useMemo(() => calculateCartTotals(items), [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        wishlist,
        wishlistItems,
        cartError,
        itemCount,
        totals,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
        syncCartFromBackend,
        syncWishlistFromBackend,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
