import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  API_CONFIG,
  createAddressApi,
  deleteAddressApi,
  fetchAddressesApi,
  fetchProfileApi,
  googleLoginApi,
  loginApi,
  registerApi,
  updateAddressApi,
  updateProfileApi,
} from '../services/api';
import { signOutSupabase } from '../services/supabase';

const AuthContext = createContext(null);

function normalizeUser(user, addresses = []) {
  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    petName: user.petName || '',
    role: user.role || 'CUSTOMER',
    joinedAt: user.createdAt ? String(user.createdAt).slice(0, 10) : '',
    addresses,
  };
}

function normalizeAddress(addr) {
  return {
    id: String(addr.id),
    backendId: addr.id,
    label: addr.label || 'Home',
    fullName: addr.fullName,
    phone: addr.phone,
    line1: addr.streetAddress,
    streetAddress: addr.streetAddress,
    city: addr.city,
    state: addr.state,
    pincode: addr.pincode,
    isDefault: Boolean(addr.isDefault),
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(API_CONFIG.tokenStorageKey) || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(API_CONFIG.tokenStorageKey)));
  const [authError, setAuthError] = useState('');

  const clearSession = useCallback(() => {
    localStorage.removeItem(API_CONFIG.tokenStorageKey);
    setToken('');
    setCurrentUser(null);
    setAddresses([]);
  }, []);

  const refreshProfileAndAddresses = useCallback(async () => {
    const activeToken = localStorage.getItem(API_CONFIG.tokenStorageKey);
    if (!activeToken) {
      setCurrentUser(null);
      setAddresses([]);
      setAuthLoading(false);
      return null;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const [profile, addrList] = await Promise.all([
        fetchProfileApi(),
        fetchAddressesApi(),
      ]);
      const normalizedAddrs = Array.isArray(addrList) ? addrList.map(normalizeAddress) : [];
      const user = normalizeUser(profile, normalizedAddrs);
      setAddresses(normalizedAddrs);
      setCurrentUser(user);
      return user;
    } catch (err) {
      if (err.status === 401) {
        clearSession();
      } else {
        setAuthError(err.message || 'Unable to load account details from server.');
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshProfileAndAddresses();
    } else {
      setAuthLoading(false);
    }
  }, [token, refreshProfileAndAddresses]);

  const establishSession = async (authResponse) => {
    localStorage.setItem(API_CONFIG.tokenStorageKey, authResponse.token);
    setToken(authResponse.token);
    const addrList = await fetchAddressesApi().catch(() => []);
    const normalizedAddrs = Array.isArray(addrList) ? addrList.map(normalizeAddress) : [];
    const user = normalizeUser(authResponse.user, normalizedAddrs);
    setAddresses(normalizedAddrs);
    setCurrentUser(user);
    return user;
  };

  const login = async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { ok: false, error: 'Please enter both email and password.' };
    }
    try {
      const res = await loginApi({ email: cleanEmail, password });
      const user = await establishSession(res);
      return { ok: true, user, live: true };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Could not reach the PawMart server. Please ensure the backend is running.',
      };
    }
  };

  const register = async ({ name, email, password, phone = '' }) => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await registerApi({
        name: name.trim(),
        email: cleanEmail,
        password,
        phone: phone.trim() || undefined,
      });
      const user = await establishSession(res);
      return { ok: true, user, live: true };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Could not create account. Please ensure the backend is running.',
      };
    }
  };

  const loginWithGoogle = useCallback(async (supabaseAccessToken) => {
    try {
      const res = await googleLoginApi(supabaseAccessToken);
      const user = await establishSession(res);
      return { ok: true, user, live: true };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Google Sign-In verification failed.',
      };
    }
  }, []);

  const updateProfile = async ({ name, phone, petName }) => {
    const updated = await updateProfileApi({
      name: name.trim(),
      phone: phone?.trim() || null,
      petName: petName?.trim() || null,
    });
    const nextUser = normalizeUser(updated, addresses);
    setCurrentUser(nextUser);
    return nextUser;
  };

  const refreshAddresses = async () => {
    const addrList = await fetchAddressesApi();
    const normalizedAddrs = Array.isArray(addrList) ? addrList.map(normalizeAddress) : [];
    setAddresses(normalizedAddrs);
    setCurrentUser((prev) => (prev ? { ...prev, addresses: normalizedAddrs } : prev));
    return normalizedAddrs;
  };

  const addAddress = async (address) => {
    const created = await createAddressApi({
      label: address.label?.trim() || 'Home',
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      streetAddress: (address.streetAddress || address.line1 || '').trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      isDefault: Boolean(address.isDefault),
    });
    await refreshAddresses();
    return normalizeAddress(created);
  };

  const updateAddress = async (addressId, address) => {
    const updated = await updateAddressApi(addressId, {
      label: address.label?.trim() || 'Home',
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      streetAddress: (address.streetAddress || address.line1 || '').trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      isDefault: address.isDefault,
    });
    await refreshAddresses();
    return normalizeAddress(updated);
  };

  const removeAddress = async (addressId) => {
    await deleteAddressApi(addressId);
    await refreshAddresses();
  };

  const logout = () => {
    clearSession();
    signOutSupabase();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser: currentUser ? { ...currentUser, addresses } : null,
        addresses,
        users: currentUser ? [currentUser] : [],
        token,
        authLoading,
        authError,
        hasBackendSession: Boolean(token),
        isAuthenticated: Boolean(token && currentUser),
        login,
        register,
        loginWithGoogle,
        logout,
        updateProfile,
        refreshAddresses,
        refreshProfileAndAddresses,
        addAddress,
        updateAddress,
        removeAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
