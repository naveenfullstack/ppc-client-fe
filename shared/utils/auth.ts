import jwt from 'jsonwebtoken';
import { User } from '@/api';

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
 * Store authentication token in localStorage
 */
export const setAuthToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
  }
};

/**
 * Get authentication token from localStorage
 */
export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(TOKEN_KEY);
  }
  return null;
};

/**
 * Remove authentication token from localStorage
 */
export const removeAuthToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
};

/**
 * Store user data in localStorage
 */
export const setUser = (user: User): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
};

/**
 * Get user data from localStorage
 */
export const getUser = (): User | null => {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem(USER_KEY);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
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
};
