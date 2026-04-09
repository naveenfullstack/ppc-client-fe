"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { apiClient, API_ENDPOINTS, CLIENT_BASE_URL, LoginRequest, SignupRequest, GoogleAuthRequest, AuthResponse } from "@/shared/config/api";
import { setAuthToken, setUser, validateToken, isAuthenticated, logout } from "@/shared/utils/auth";
import { saveWorkspace } from "@/shared/utils/workspaceGuard";
import Loader from "@/shared/components/loaders/Loader";
import { useVisitorTracking } from "@/shared/hooks/useVisitorTracking";
import AuthCarousel from "../../shared/components/AuthCarousel";
import Link from "next/link";

function AuthContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const page = searchParams.get("page");
  const emailParam = searchParams.get("email") || "";
  const planIdParam = searchParams.get("planId") || "";
  const isAnnualParam = searchParams.get("isAnnual") || "";
  const password = searchParams.get("password") || "";
  const navigateTo = searchParams.get("navigateTo") || "";
  const hash = searchParams.get("hash") || "";
  const workspaceIdParam = searchParams.get("workspaceId") || "";

  const [login, setLogin] = useState(page !== "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);

  // Ref for Google button
  const googleButtonRef = useRef<HTMLDivElement>(null);

  /**
   * Helper function to set selected workspace from parameter if it exists and user has multiple workspaces
   */
  const setSelectedWorkspaceFromParam = (user: any): void => {
    if (workspaceIdParam && user?.workspaces && user.workspaces.length > 1) {
      const matchedWorkspace = user.workspaces.find(
        (ws: any) => ws.workspaceId === workspaceIdParam
      );
      if (matchedWorkspace) {
        saveWorkspace(matchedWorkspace);
      }
    }
  };

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  // Prefill email from query param on mount
  useEffect(() => {
    if (emailParam) {
      setLoginEmail(emailParam);
      setSignupEmail(emailParam);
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
          const response = await apiClient.post<any>(
            API_ENDPOINTS.LOGIN,
            {
              email: emailParam,
              password: authPassword,
              rememberMe: false,
            } as LoginRequest
          );

          // Check if two-step verification is enabled
          if (response.data.twoStepEnabled && response.data.tempToken) {
            sessionStorage.setItem('tempToken', response.data.tempToken);
            sessionStorage.setItem('rememberMe', 'false');
            if (navigateTo) {
              sessionStorage.setItem('navigateTo', navigateTo);
            }
            router.push('/auth/two-step');
            return;
          }

          // Decode token and check expiration
          const decoded = validateToken(response.data.token);
          if (decoded) {
            setAuthToken(response.data.token);
            setUser(response.data.user);
            setSelectedWorkspaceFromParam(response.data.user);
            sessionStorage.removeItem('navigateTo');

            // Navigate to specified path or default
            const destination = navigateTo || "/dashboard/build-hub/web-builder";
            router.push(destination);
          } else {
            setError("Token is expired");
            setChecking(false);
          }
        } catch (err: any) {
          setError(err.response?.data?.message || err.message || "Auto-login failed. Please try again.");
          setChecking(false);
        }
      } else if (isAuthenticated()) {
        // Normal authentication check
        sessionStorage.removeItem('navigateTo');
        router.push(navigateTo || "/dashboard");
      } else {
        setChecking(false);
      }
    };

    autoLogin();
  }, [router, emailParam, password, navigateTo, hash, workspaceIdParam]);

  useEffect(() => {
    if (page === "signup") {
      setLogin(false);
    } else {
      setLogin(true);
    }
  }, [page]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiClient.post<any>(
        API_ENDPOINTS.LOGIN,
        {
          email: loginEmail,
          password: loginPassword,
          rememberMe: rememberMe,
        } as LoginRequest
      );

      // Check if two-step verification is enabled
      if (response.data.twoStepEnabled && response.data.tempToken) {
        // Store tempToken and rememberMe for two-step verification
        sessionStorage.setItem('tempToken', response.data.tempToken);
        sessionStorage.setItem('rememberMe', rememberMe.toString());
        if (navigateTo) {
          sessionStorage.setItem('navigateTo', navigateTo);
        }
        // Navigate to two-step verification page
        router.push('/auth/two-step');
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
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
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
      setError(err.response?.data?.message || err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiClient.post<AuthResponse>(
        API_ENDPOINTS.SIGNUP,
        {
          firstName,
          lastName,
          email: signupEmail,
          password: signupPassword,
        } as SignupRequest
      );

      // Decode token and check expiration
      const decoded = validateToken(response.data.token);
      if (decoded) {
        // Store token and user data
        setAuthToken(response.data.token);
        setUser(response.data.user);
        setSelectedWorkspaceFromParam(response.data.user);
        sessionStorage.removeItem('navigateTo');
        // Check if user has workspaces
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
          // Navigate to create workspace if no workspaces
          const workspaceUrl = navigateTo
            ? navigateTo
            : planIdParam && isAnnualParam
              ? `/dashboard/create-a-workspace?planId=${planIdParam}&isAnnual=${isAnnualParam}`
              : planIdParam
                ? `/dashboard/create-a-workspace?planId=${planIdParam}`
                : "/dashboard/create-a-workspace";
          router.push(workspaceUrl);
        } else {
          // Navigate to dashboard
          router.push(navigateTo || "/dashboard");
        }
      } else {
        setError("Token is expired");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async (credentialResponse: CredentialResponse) => {
    setError("");
    setLoading(true);

    try {
      // Decode JWT token from Google
      const credential = credentialResponse.credential;
      if (!credential) {
        setError("Google authentication failed");
        return;
      }

      // Parse the JWT token to get user info
      const payload = JSON.parse(atob(credential.split('.')[1]));

      const response = await apiClient.post<any>(
        API_ENDPOINTS.GOOGLE_AUTH,
        {
          firstName: payload.given_name || '',
          lastName: payload.family_name || '',
          email: payload.email,
          googleId: payload.sub,
          profileImage: payload.picture || '',
          rememberMe: rememberMe,
        } as GoogleAuthRequest
      );

      // Check if two-step verification is enabled
      if (response.data.twoStepEnabled && response.data.tempToken) {
        // Store tempToken and rememberMe for two-step verification
        sessionStorage.setItem('tempToken', response.data.tempToken);
        sessionStorage.setItem('rememberMe', rememberMe.toString());
        if (navigateTo) {
          sessionStorage.setItem('navigateTo', navigateTo);
        }
        // Navigate to two-step verification page
        router.push('/auth/two-step');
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
        sessionStorage.removeItem('navigateTo');
        // Check if user has workspaces
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
          // Navigate to create workspace if no workspaces
          const workspaceUrl = navigateTo
            ? navigateTo
            : planIdParam && isAnnualParam
              ? `/dashboard/create-a-workspace?planId=${planIdParam}&isAnnual=${isAnnualParam}`
              : planIdParam
                ? `/dashboard/create-a-workspace?planId=${planIdParam}`
                : "/dashboard/create-a-workspace";
          router.push(workspaceUrl);
        } else {
          // Navigate to dashboard
          router.push(navigateTo || "/dashboard");
        }
      } else {
        setError("Token is expired");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Google authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <Loader message="Checking authentication..." />;
  }

  const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="bg-white min-h-screen flex text-black">
        <AuthCarousel />
        <div className="w-full flex justify-center items-center py-12 px-6">
          <div className="w-full max-w-md space-y-8">
            <div className="space-y-2">
              <div className="flex justify-center mb-4">
                <img src="../favicon.ico" alt="Pepcut Logo" className="h-12 w-auto" />
              </div>
              <p className="text-center font-bold text-2xl text-gray-900">{login ? "Login Pepcut" : "Sign Up Pepcut"}</p>
              <p className="text-center text-sm text-gray-600">
                Pepcut gives you all the business tools that your brand needs to shine
              </p>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
                  {error}
                </div>
              )}
            </div>

            {login ? (
              <form onSubmit={handleLogin} className="space-y-5">
                {/* Google Sign In Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    const googleButton = googleButtonRef.current?.querySelector('div[role="button"]') as HTMLElement;
                    if (googleButton) {
                      googleButton.click();
                    }
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    const googleButton = googleButtonRef.current?.querySelector('div[role="button"]') as HTMLElement;
                    if (googleButton) {
                      googleButton.click();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 hover:shadow touch-manipulation"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.9895 10.1871C19.9895 9.36767 19.9214 8.76973 19.7742 8.14966H10.1992V11.848H15.8195C15.7062 12.7671 15.0943 14.1512 13.7346 15.0813L13.7155 15.2051L16.7429 17.4969L16.9527 17.5174C18.8789 15.7789 19.9895 13.221 19.9895 10.1871Z" fill="#4285F4" />
                    <path d="M10.1993 19.9313C12.9527 19.9313 15.2643 19.0454 16.9527 17.5174L13.7346 15.0813C12.8734 15.6682 11.7176 16.0779 10.1993 16.0779C7.50243 16.0779 5.21352 14.3395 4.39759 11.9366L4.27799 11.9465L1.13003 14.3273L1.08887 14.4391C2.76588 17.6945 6.21061 19.9313 10.1993 19.9313Z" fill="#34A853" />
                    <path d="M4.39748 11.9366C4.18219 11.3166 4.05759 10.6521 4.05759 9.96565C4.05759 9.27909 4.18219 8.61473 4.38615 7.99466L4.38045 7.8626L1.19304 5.44366L1.08875 5.49214C0.397576 6.84305 0.000976562 8.36008 0.000976562 9.96565C0.000976562 11.5712 0.397576 13.0882 1.08875 14.4391L4.39748 11.9366Z" fill="#FBBC05" />
                    <path d="M10.1993 3.85336C12.1142 3.85336 13.406 4.66168 14.1425 5.33717L17.0207 2.59107C15.253 0.985496 12.9527 0 10.1993 0C6.2106 0 2.76588 2.23672 1.08887 5.49214L4.38626 7.99466C5.21352 5.59183 7.50242 3.85336 10.1993 3.85336Z" fill="#EB4335" />
                  </svg>
                  <span className="text-sm font-medium">Sign in with Google</span>
                </button>
                <div ref={googleButtonRef} className="fixed" style={{ top: '-9999px', left: '-9999px', visibility: 'hidden' }}>
                  <GoogleLogin
                    onSuccess={handleGoogleAuth}
                    onError={() => setError('Google login failed')}
                    useOneTap={false}
                    use_fedcm_for_prompt={false}
                    text="signin_with"
                    shape="rectangular"
                    size="large"
                    width="400"
                    logo_alignment="center"
                  />
                </div>

                {/* Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-3 bg-gray-50 text-gray-500">or Sign in with Email</span>
                  </div>
                </div>

                {/* Email Input */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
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
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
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
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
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
                  <Link href="/auth/forget-password" className="text-sm text-blue-600 hover:underline transition-colors">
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

                {/* Sign Up Link */}
                <p className="text-center text-sm text-gray-600">
                  Not registered yet?{" "}
                  <span onClick={() => setLogin(false)} className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors">
                    Create an Account
                  </span>
                </p>
              </form>
            ) : (
              // Sign Up Form
              <form onSubmit={handleSignup} className="space-y-5">
                {/* Google Sign Up Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    const googleButton = googleButtonRef.current?.querySelector('div[role="button"]') as HTMLElement;
                    if (googleButton) {
                      googleButton.click();
                    }
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    const googleButton = googleButtonRef.current?.querySelector('div[role="button"]') as HTMLElement;
                    if (googleButton) {
                      googleButton.click();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow touch-manipulation"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.9895 10.1871C19.9895 9.36767 19.9214 8.76973 19.7742 8.14966H10.1992V11.848H15.8195C15.7062 12.7671 15.0943 14.1512 13.7346 15.0813L13.7155 15.2051L16.7429 17.4969L16.9527 17.5174C18.8789 15.7789 19.9895 13.221 19.9895 10.1871Z" fill="#4285F4" />
                    <path d="M10.1993 19.9313C12.9527 19.9313 15.2643 19.0454 16.9527 17.5174L13.7346 15.0813C12.8734 15.6682 11.7176 16.0779 10.1993 16.0779C7.50243 16.0779 5.21352 14.3395 4.39759 11.9366L4.27799 11.9465L1.13003 14.3273L1.08887 14.4391C2.76588 17.6945 6.21061 19.9313 10.1993 19.9313Z" fill="#34A853" />
                    <path d="M4.39748 11.9366C4.18219 11.3166 4.05759 10.6521 4.05759 9.96565C4.05759 9.27909 4.18219 8.61473 4.38615 7.99466L4.38045 7.8626L1.19304 5.44366L1.08875 5.49214C0.397576 6.84305 0.000976562 8.36008 0.000976562 9.96565C0.000976562 11.5712 0.397576 13.0882 1.08875 14.4391L4.39748 11.9366Z" fill="#FBBC05" />
                    <path d="M10.1993 3.85336C12.1142 3.85336 13.406 4.66168 14.1425 5.33717L17.0207 2.59107C15.253 0.985496 12.9527 0 10.1993 0C6.2106 0 2.76588 2.23672 1.08887 5.49214L4.38626 7.99466C5.21352 5.59183 7.50242 3.85336 10.1993 3.85336Z" fill="#EB4335" />
                  </svg>
                  <span className="text-sm font-medium">Sign up with Google</span>
                </button>
                <div ref={googleButtonRef} className="fixed" style={{ top: '-9999px', left: '-9999px', visibility: 'hidden' }}>
                  <GoogleLogin
                    onSuccess={handleGoogleAuth}
                    onError={() => setError('Google signup failed')}
                    useOneTap={false}
                    use_fedcm_for_prompt={false}
                    text="signup_with"
                    shape="rectangular"
                    size="large"
                    width="400"
                    logo_alignment="center"
                  />
                </div>

                {/* Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-3 bg-gray-50 text-gray-500">or Sign up with Email</span>
                  </div>
                </div>

                {/* Name Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1.5">
                      First Name*
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full outline-none px-4 py-2.5 border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="John"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1.5">
                      Last Name*
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full outline-none px-4 py-2.5 border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="Doe"
                      required
                    />
                  </div>
                </div>

                {/* Email Input */}
                <div>
                  <label htmlFor="signup-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email*
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    className="w-full outline-none px-4 py-2.5 border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="mail@website.com"
                    required
                    autoComplete="email"
                  />
                </div>

                {/* Password Input */}
                <div>
                  <label htmlFor="signup-password" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Password*
                  </label>
                  <div className="flex gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                    <input
                      id="signup-password"
                      type={showPassword ? "text" : "password"}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="w-full outline-none text-sm bg-transparent text-gray-900 placeholder:text-gray-400"
                      placeholder="Min. 8 character"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-gray-500 hover:text-gray-700 hover:cursor-pointer transition-colors"
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Terms and Conditions Checkbox */}
                <div className="flex items-start gap-2">
                  <input
                    id="terms"
                    type="checkbox"
                    checked={agreeToTerms}
                    onChange={(e) => setAgreeToTerms(e.target.checked)}
                    className="w-4 h-4 border-gray-300 rounded text-primary focus:ring-primary mt-0.5"
                    required
                  />
                  <label htmlFor="terms" className="text-sm text-gray-700">
                    I agree to the{" "}
                    <span
                      onClick={() => window.open(`${CLIENT_BASE_URL}/terms-and-conditions`, '_blank')}
                      className="text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-colors font-semibold"
                    >
                      Terms and Conditions
                    </span>
                    {" "}and{" "}
                    <span
                      onClick={() => window.open(`${CLIENT_BASE_URL}/privacy-policy`, '_blank')}
                      className="text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-colors font-semibold"
                    >
                      Privacy policy
                    </span>
                  </label>
                </div>

                {/* Sign Up Button */}
                <button
                  type="submit"
                  disabled={loading || !agreeToTerms}
                  className="w-full bg-primary hover:bg-primary/90 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                >
                  {loading ? "Signing up..." : "Sign Up"}
                </button>

                {/* Login Link */}
                <p className="text-center text-sm text-gray-600">
                  Already have an account?{" "}
                  <span onClick={() => setLogin(true)} className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors">
                    Login
                  </span>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Loader />}>
      <AuthContent />
    </Suspense>
  );
}
