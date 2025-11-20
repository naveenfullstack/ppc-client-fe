import axios from 'axios';

// API Base URL
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '';

// API Headers
export const API_HEADERS = {
  'Content-Type': 'application/json',
  'apiKey': 'pepcut-console-api-key-2025',
  'clientId': 'pepcut-console-client-web-app',
};

// API Endpoints
export const API_ENDPOINTS = {
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
};

// Create axios instance with default configuration
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: API_HEADERS,
  withCredentials: false,
  timeout: 30000,
});

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK') {
      console.error('Network error - possible CORS issue');
      error.message = 'Network error. Please check your connection or contact support.';
    }
    return Promise.reject(error);
  }
);

// TypeScript Interfaces
export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}

export interface User {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  createdAt: string;
  lastUpdated: string;
  lastLogin?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}
