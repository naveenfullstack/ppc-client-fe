import jwt from 'jsonwebtoken';
import { User } from '@/shared/config/api';
import Cookies from 'js-cookie';

const TOKEN_KEY = 'pepcut_auth_token';
const USER_KEY = 'pepcut_user';
const JWT_SECRET = process.env.NEXT_PUBLIC_JWT_SECRET || 'pepcut-console-jwt-secret-2025-super-secure-key';

interface DecodedToken {
  userId: string;
  email: string;
  username: string;
  iat: number;
  exp: number;
}

/**
 * Store authentication token in secure cookie
 */
export const setAuthToken = (token: string): void => {
  Cookies.set(TOKEN_KEY, token, {
    expires: 7, // 7 days
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // Changed from 'strict' to 'lax' for better compatibility
    path: '/'
  });
};

/**
 * Get authentication token from cookie
 */
export const getAuthToken = (): string | null => {
  return Cookies.get(TOKEN_KEY) || null;
};

/**
 * Remove authentication token from cookie
 */
export const removeAuthToken = (): void => {
  Cookies.remove(TOKEN_KEY);
  Cookies.remove(USER_KEY);
};

/**
 * Store user data in secure cookie
 */
export const setUser = (user: User): void => {
  // Get existing user data and merge with new data to preserve all fields
  const existingUser = getUser();
  const mergedUser = existingUser ? { ...existingUser, ...user } : user;
  
  Cookies.set(USER_KEY, JSON.stringify(mergedUser), {
    expires: 7, // 7 days
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // Changed from 'strict' to 'lax' for better compatibility
    path: '/'
  });
};

/**
 * Get user data from cookie
 */
export const getUser = (): User | null => {
  const userStr = Cookies.get(USER_KEY);
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  }
  return null;
};

/**
 * Decode JWT token and check expiration only
 * Token is trusted from backend, only checking if expired
 */
export const validateToken = (token: string): DecodedToken | null => {
  try {
    // Decode without verification since backend already validated it
    const decoded = jwt.decode(token) as DecodedToken;

    if (!decoded) {
      return null;
    }

    // Only check if token is expired
    const currentTime = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < currentTime) {
      console.log('Token expired');
      return null;
    }

    return decoded;
  } catch (error) {
    console.error('Token decode failed:', error);
    return null;
  }
};

/**
 * Check if user is authenticated
 */
export const isAuthenticated = (): boolean => {
  const token = getAuthToken();
  if (!token) {
    return false;
  }

  const decoded = validateToken(token);
  return decoded !== null;
};

/**
 * Logout user by removing token and user data
 */
export const logout = (): void => {
  removeAuthToken();

  // Remove workspace-related cookies
  Cookies.remove('selectedWorkspace', { path: '/' });
  Cookies.remove('pepcut_selected_workspace', { path: '/' });

  // Clear all browser cache and storage
  if (typeof window !== 'undefined') {
    // Clear localStorage
    localStorage.clear();

    // Clear sessionStorage
    sessionStorage.clear();

    // Clear all cookies
    const allCookies = Cookies.get();
    Object.keys(allCookies).forEach(cookieName => {
      Cookies.remove(cookieName, { path: '/' });
      // Also try removing without path in case it was set differently
      Cookies.remove(cookieName);
    });

    // Clear cache storage if available
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      });
    }

    // Dispatch a custom event to notify components to clear their state and React Query cache
    window.dispatchEvent(new Event('user-logged-out'));
    
    // Trigger a hard reload after a short delay to ensure all state is cleared
    setTimeout(() => {
      window.location.href = '/auth';
    }, 100);
  }
};
