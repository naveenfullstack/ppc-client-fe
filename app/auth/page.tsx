"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  apiClient,
  API_ENDPOINTS,
  LoginRequest,
  AuthResponse,
} from "@/shared/config/api";
import {
  setAuthToken,
  setUser,
  validateToken,
  isAuthenticated,
  logout,
} from "@/shared/utils/auth";
import { saveWorkspace } from "@/shared/utils/workspaceGuard";
import Loader from "@/shared/components/loaders/Loader";
import { useVisitorTracking } from "@/shared/hooks/useVisitorTracking";
import AuthCarousel from "../../shared/components/AuthCarousel";
import Link from "next/link";

function AuthContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const emailParam = searchParams.get("email") || "";
  const password = searchParams.get("password") || "";
  const navigateTo = searchParams.get("navigateTo") || "";
  const hash = searchParams.get("hash") || "";
  const workspaceIdParam = searchParams.get("workspaceId") || "";

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  /**
   * Helper function to set selected workspace from parameter if it exists and user has multiple workspaces
   */
  const setSelectedWorkspaceFromParam = (user: any): void => {
    if (workspaceIdParam && user?.workspaces && user.workspaces.length > 1) {
      const matchedWorkspace = user.workspaces.find(
        (ws: any) => ws.workspaceId === workspaceIdParam,
      );
      if (matchedWorkspace) {
        saveWorkspace(matchedWorkspace);
      }
    }
  };

  // Prefill email from query param on mount
  useEffect(() => {
    if (emailParam) {
      setLoginEmail(emailParam);
    }
  }, [emailParam]);

  useVisitorTracking({
    sendToAPI: true,
    cacheDuration: 24 * 60 * 60 * 1000,
  });

  // Check if user is already authenticated and handle auto-login
  useEffect(() => {
    const autoLogin = async () => {
      const authPassword = hash || password;
      // If email and password are provided in params, perform auto-login
      if (emailParam && authPassword) {
        // If user is already logged in, log them out first
        if (isAuthenticated()) {
          logout();
        }

        // Perform auto-login
        try {
          const response = await apiClient.post<any>(API_ENDPOINTS.LOGIN, {
            email: emailParam,
            password: authPassword,
            rememberMe: false,
          } as LoginRequest);

          // Check if two-step verification is enabled
          if (response.data.twoStepEnabled && response.data.tempToken) {
            sessionStorage.setItem("tempToken", response.data.tempToken);
            sessionStorage.setItem("rememberMe", "false");
            if (navigateTo) {
              sessionStorage.setItem("navigateTo", navigateTo);
            }
            router.push("/auth/two-step");
            return;
          }

          // Decode token and check expiration
          const decoded = validateToken(response.data.token);
          if (decoded) {
            setAuthToken(response.data.token);
            setUser(response.data.user);
            setSelectedWorkspaceFromParam(response.data.user);
            sessionStorage.removeItem("navigateTo");

            // Navigate to specified path or default
            const destination =
              navigateTo || "/dashboard/build-hub/web-builder";
            router.push(destination);
          } else {
            setError("Token is expired");
            setChecking(false);
          }
        } catch (err: any) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Auto-login failed. Please try again.",
          );
          setChecking(false);
        }
      } else if (isAuthenticated()) {
        // Normal authentication check
        sessionStorage.removeItem("navigateTo");
        router.push(navigateTo || "/dashboard");
      } else {
        setChecking(false);
      }
    };

    autoLogin();
  }, [router, emailParam, password, navigateTo, hash, workspaceIdParam]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiClient.post<any>(API_ENDPOINTS.LOGIN, {
        email: loginEmail,
        password: loginPassword,
        rememberMe: rememberMe,
      } as LoginRequest);

      // Check if two-step verification is enabled
      if (response.data.twoStepEnabled && response.data.tempToken) {
        // Store tempToken and rememberMe for two-step verification
        sessionStorage.setItem("tempToken", response.data.tempToken);
        sessionStorage.setItem("rememberMe", rememberMe.toString());
        if (navigateTo) {
          sessionStorage.setItem("navigateTo", navigateTo);
        }
        // Navigate to two-step verification page
        router.push("/auth/two-step");
        return;
      }

      // Normal login flow (no two-step)
      // Decode token and check expiration
      const decoded = validateToken(response.data.token);
      if (decoded) {
        // Store token and user data
        setAuthToken(response.data.token);
        setUser(response.data.user);
        setSelectedWorkspaceFromParam(response.data.user);

        // Check if user has workspaces
        if (
          !response.data.user.workspaces ||
          response.data.user.workspaces.length === 0
        ) {
          // Navigate to navigateTo or create workspace if no workspaces
          router.push(navigateTo || "/dashboard/create-a-workspace");
        } else {
          // Navigate to navigateTo or dashboard
          router.push(navigateTo || "/dashboard");
        }
      } else {
        setError("Token is expired");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <Loader message="Checking authentication..." />;
  }

  return (
    <div className="bg-white min-h-screen flex text-black">
      <AuthCarousel />
      <div className="w-full flex justify-center items-center py-12 px-6">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <div className="flex justify-center mb-4">
              <img
                src="../favicon.ico"
                alt="Fitwin Logo"
                className="h-12 w-auto"
              />
            </div>
            <p className="text-center font-bold text-2xl text-gray-900">
              Login Fitwin
            </p>
            <p className="text-center text-sm text-gray-600">
              Fitwin gives you all the business tools that your <br /> brand
              needs to shine
            </p>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
                {error}
              </div>
            )}
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email Input */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Email*
              </label>
              <input
                id="email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full outline-none px-4 py-2.5 border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="mail@website.com"
                required
                autoComplete="email"
              />
            </div>

            {/* Password Input */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Password*
              </label>
              <div className="flex gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-lg text-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                  placeholder="Min. 8 character"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition-colors"
                >
                  {showPassword ? (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 border-gray-300 rounded text-primary focus:ring-primary"
                />
                <label htmlFor="remember" className="text-sm text-gray-700">
                  Remember me
                </label>
              </div>
              <Link
                href="/auth/forget-password"
                className="text-sm text-blue-600 hover:underline transition-colors"
              >
                Forget password?
              </Link>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loader />}>
      <AuthContent />
    </Suspense>
  );
}
