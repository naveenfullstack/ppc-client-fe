"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { apiClient, API_ENDPOINTS, LoginRequest, SignupRequest, GoogleAuthRequest, AuthResponse } from "@/api";
import { setAuthToken, setUser, validateToken, isAuthenticated } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import { useVisitorTracking } from "@/shared/hooks/useVisitorTracking";

function AuthContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const page = searchParams.get("page");

  const [login, setLogin] = useState(page !== "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup form state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  // Carousel state for metrics slides
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('right');

  useVisitorTracking({
    sendToAPI: true,
    cacheDuration: 24 * 60 * 60 * 1000,
  });

  // Check if user is already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      router.push("/dashboard");
    } else {
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    if (page === "signup") {
      setLogin(false);
    } else {
      setLogin(true);
    }
  }, [page]);

  // Auto-switch slides every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setDirection('right');
      setTimeout(() => {
        setCurrentSlide((prev) => (prev + 1) % 3);
        setIsAnimating(false);
      }, 400);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await apiClient.post<AuthResponse>(
        API_ENDPOINTS.LOGIN,
        {
          email: loginEmail,
          password: loginPassword,
        } as LoginRequest
      );

      // Decode token and check expiration
      const decoded = validateToken(response.data.token);
      if (decoded) {
        // Store token and user data
        setAuthToken(response.data.token);
        setUser(response.data.user);

        // Check if user has workspaces
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
          // Navigate to create workspace if no workspaces
          router.push("/dashboard/create-a-workspace");
        } else {
          // Navigate to dashboard
          router.push("/dashboard");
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

        // Check if user has workspaces
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
          // Navigate to create workspace if no workspaces
          router.push("/dashboard/create-a-workspace");
        } else {
          // Navigate to dashboard
          router.push("/dashboard");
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

      const response = await apiClient.post<AuthResponse>(
        API_ENDPOINTS.GOOGLE_AUTH,
        {
          firstName: payload.given_name || '',
          lastName: payload.family_name || '',
          email: payload.email,
          googleId: payload.sub,
          profileImage: payload.picture || '',
        } as GoogleAuthRequest
      );

      // Decode token and check expiration
      const decoded = validateToken(response.data.token);
      if (decoded) {
        // Store token and user data
        setAuthToken(response.data.token);
        setUser(response.data.user);

        // Check if user has workspaces
        if (!response.data.user.workspaces || response.data.user.workspaces.length === 0) {
          // Navigate to create workspace if no workspaces
          router.push("/dashboard/create-a-workspace");
        } else {
          // Navigate to dashboard
          router.push("/dashboard");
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

  const slides = [
    {
      title: "Turn your ideas into reality.",
      subtitle: "Consistent quality and experience across all platforms and devices.",
      layout: "chart-focused"
    },
    {
      title: "All-in-one business solution.",
      subtitle: "Manage inventory, bookings, and sales from one powerful dashboard.",
      layout: "grid-cards"
    },
    {
      title: "Grow your business faster.",
      subtitle: "Powerful analytics and insights to help you make better decisions.",
      layout: "stats-dashboard"
    }
  ];

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="bg-white min-h-screen flex text-black">
        <style jsx global>{`
          @keyframes fadeIn {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes slideUp {
            from {
              opacity: 0;
              height: 0;
            }
            to {
              opacity: 1;
            }
          }
          @keyframes slideOutLeft {
            from {
              opacity: 1;
              transform: translateX(0);
            }
            to {
              opacity: 0;
              transform: translateX(-100px);
            }
          }

          @keyframes slideInRight {
            from {
              opacity: 0;
              transform: translateX(100px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @keyframes slideOutRight {
            from {
              opacity: 1;
              transform: translateX(0);
            }
            to {
              opacity: 0;
              transform: translateX(100px);
            }
          }

          @keyframes slideInLeft {
            from {
              opacity: 0;
              transform: translateX(-100px);
            }
            to {
              opacity: 1;
              transform: translateX(0);
            }
          }

          .animate-fadeIn {
            animation: fadeIn 0.8s ease-out forwards;
          }

          .animate-slideUp {
            animation: slideUp 0.8s ease-out forwards;
          }

          .slide-transition-enter-right {
            animation: slideInRight 0.5s ease-out forwards;
          }

          .slide-transition-exit-left {
            animation: slideOutLeft 0.4s ease-in forwards;
          }

          .slide-transition-enter-left {
            animation: slideInLeft 0.5s ease-out forwards;
          }

          .slide-transition-exit-right {
            animation: slideOutRight 0.4s ease-in forwards;
          }
        `}</style>
        <div className="max-[1100px]:hidden w-full bg-gradient-to-br from-[#4318FF] to-[#7B61FF] relative overflow-hidden flex items-center justify-center p-12">
          {/* Decorative circles */}
          <div className="absolute top-10 right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-10 w-60 h-60 bg-white/10 rounded-full blur-3xl"></div>

          <div className="relative z-10 w-full max-w-xl">
            <div className="space-y-8">
              <div className={`text-center space-y-3 ${isAnimating
                ? direction === 'right' ? 'slide-transition-exit-left' : 'slide-transition-exit-right'
                : direction === 'right' ? 'slide-transition-enter-right' : 'slide-transition-enter-left'
                }`}>
                <h1 className="text-white font-bold text-4xl leading-tight">
                  {slides[currentSlide].title}
                </h1>
                <p className="text-white/80 text-sm max-w-md mx-auto">
                  {slides[currentSlide].subtitle}
                </p>
              </div>

              <div className={`space-y-4 ${isAnimating
                ? direction === 'right' ? 'slide-transition-exit-left' : 'slide-transition-exit-right'
                : direction === 'right' ? 'slide-transition-enter-right' : 'slide-transition-enter-left'
                }`}>
                {/* Layout 1: Chart Focused with Bar Graph */}
                {slides[currentSlide].layout === 'chart-focused' && (
                  <>
                    <div className="bg-white rounded-2xl p-6 shadow-xl">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <p className="text-gray-500 text-xs font-medium mb-1">Total Revenue</p>
                          <h3 className="text-3xl font-bold text-gray-900">$162,751</h3>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">Last year</p>
                          <p className="text-lg font-semibold text-gray-700">$172,832</p>
                        </div>
                      </div>
                      <div className="flex items-end gap-1 h-20">
                        {[40, 65, 45, 80, 60, 95, 75, 85, 70, 90, 65, 100].map((height, idx) => (
                          <div
                            key={idx}
                            className="flex-1 bg-gradient-to-t from-purple-600 to-purple-300 rounded-t transition-all duration-500 ease-in-out hover:from-purple-700"
                            style={{ height: `${height}%` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/95 backdrop-blur rounded-xl p-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="text-3xl">📦</div>
                          <div>
                            <p className="text-gray-500 text-xs font-medium">Orders</p>
                            <p className="text-xl font-bold text-gray-900">2,847</p>
                            <p className="text-xs text-green-600 font-medium">+12.5%</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-white/95 backdrop-blur rounded-xl p-4 shadow-lg">
                        <div className="flex items-center gap-3">
                          <div className="text-3xl">👥</div>
                          <div>
                            <p className="text-gray-500 text-xs font-medium">Customers</p>
                            <p className="text-xl font-bold text-gray-900">8,394</p>
                            <p className="text-xs text-green-600 font-medium">+8.2%</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Layout 2: Grid Cards with Progress Circles */}
                {slides[currentSlide].layout === 'grid-cards' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 bg-gradient-to-br from-white to-purple-50 rounded-2xl p-6 shadow-xl">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-gray-500 text-xs font-medium mb-1">Inventory Status</p>
                          <h3 className="text-4xl font-bold text-gray-900">1,245</h3>
                          <p className="text-sm text-gray-600 mt-1">of 2,500 items in stock</p>
                        </div>
                        <div className="relative w-24 h-24">
                          <svg className="transform -rotate-90 w-24 h-24">
                            <circle cx="48" cy="48" r="40" stroke="#e5e7eb" strokeWidth="8" fill="none" />
                            <circle cx="48" cy="48" r="40" stroke="#7B61FF" strokeWidth="8" fill="none"
                              strokeDasharray={`${(1245 / 2500) * 251.2} 251.2`}
                              className="transition-all duration-1000 ease-out" />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-lg font-bold text-purple-600">50%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl p-5 shadow-lg border-l-4 border-green-500">
                      <p className="text-gray-500 text-xs font-medium mb-2">📅 Bookings Today</p>
                      <p className="text-3xl font-bold text-gray-900">47</p>
                      <p className="text-xs text-green-600 font-medium mt-1">↑ +23% from yesterday</p>
                    </div>
                    <div className="bg-white rounded-xl p-5 shadow-lg border-l-4 border-blue-500">
                      <p className="text-gray-500 text-xs font-medium mb-2">💰 Avg. Order</p>
                      <p className="text-3xl font-bold text-gray-900">$142</p>
                      <p className="text-xs text-blue-600 font-medium mt-1">↑ +5.8% this week</p>
                    </div>
                  </div>
                )}

                {/* Layout 3: Stats Dashboard with Mini Charts */}
                {slides[currentSlide].layout === 'stats-dashboard' && (
                  <div className="space-y-3">
                    <div className="bg-white rounded-2xl p-5 shadow-xl">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="text-gray-500 text-xs font-medium">Conversion Rate</p>
                          <p className="text-3xl font-bold text-gray-900">3.24%</p>
                        </div>
                        <div className="flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-full">
                          <span className="text-green-600 text-xs font-semibold">+13.7%</span>
                          <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                      <div className="flex gap-1 h-12">
                        {[2.1, 2.4, 2.8, 2.6, 2.9, 3.1, 2.8, 3.0, 3.2, 3.4, 3.1, 3.24].map((val, idx) => (
                          <div key={idx} className="flex-1 flex flex-col justify-end">
                            <div
                              className="w-full bg-gradient-to-t from-green-500 to-green-300 rounded-t"
                              style={{ height: `${(val / 3.5) * 100}%` }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 shadow-lg text-white">
                        <p className="text-xs opacity-90 mb-1">🌐 Traffic</p>
                        <p className="text-2xl font-bold">45.2K</p>
                        <p className="text-xs opacity-75 mt-1">This month</p>
                      </div>
                      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 shadow-lg text-white">
                        <p className="text-xs opacity-90 mb-1">⚡ Active</p>
                        <p className="text-2xl font-bold">1,847</p>
                        <p className="text-xs opacity-75 mt-1">Right now</p>
                      </div>
                      <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl p-4 shadow-lg text-white">
                        <p className="text-xs opacity-90 mb-1">❤️ Engaged</p>
                        <p className="text-2xl font-bold">89%</p>
                        <p className="text-xs opacity-75 mt-1">+12% up</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-center gap-2 pt-4">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      if (idx !== currentSlide) {
                        setIsAnimating(true);
                        setDirection(idx > currentSlide ? 'right' : 'left');
                        setTimeout(() => {
                          setCurrentSlide(idx);
                          setIsAnimating(false);
                        }, 400);
                      }
                    }}
                    className={`h-2 rounded-full transition-all duration-500 ease-in-out transform hover:scale-125 ${idx === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
                      }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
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
                  onClick={() => {
                    const googleLoginButton = document.querySelector('[aria-labelledby]') as HTMLElement;
                    if (googleLoginButton) googleLoginButton.click();
                  }}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 hover:shadow"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.9895 10.1871C19.9895 9.36767 19.9214 8.76973 19.7742 8.14966H10.1992V11.848H15.8195C15.7062 12.7671 15.0943 14.1512 13.7346 15.0813L13.7155 15.2051L16.7429 17.4969L16.9527 17.5174C18.8789 15.7789 19.9895 13.221 19.9895 10.1871Z" fill="#4285F4" />
                    <path d="M10.1993 19.9313C12.9527 19.9313 15.2643 19.0454 16.9527 17.5174L13.7346 15.0813C12.8734 15.6682 11.7176 16.0779 10.1993 16.0779C7.50243 16.0779 5.21352 14.3395 4.39759 11.9366L4.27799 11.9465L1.13003 14.3273L1.08887 14.4391C2.76588 17.6945 6.21061 19.9313 10.1993 19.9313Z" fill="#34A853" />
                    <path d="M4.39748 11.9366C4.18219 11.3166 4.05759 10.6521 4.05759 9.96565C4.05759 9.27909 4.18219 8.61473 4.38615 7.99466L4.38045 7.8626L1.19304 5.44366L1.08875 5.49214C0.397576 6.84305 0.000976562 8.36008 0.000976562 9.96565C0.000976562 11.5712 0.397576 13.0882 1.08875 14.4391L4.39748 11.9366Z" fill="#FBBC05" />
                    <path d="M10.1993 3.85336C12.1142 3.85336 13.406 4.66168 14.1425 5.33717L17.0207 2.59107C15.253 0.985496 12.9527 0 10.1993 0C6.2106 0 2.76588 2.23672 1.08887 5.49214L4.38626 7.99466C5.21352 5.59183 7.50242 3.85336 10.1993 3.85336Z" fill="#EB4335" />
                  </svg>
                  <span className="text-sm font-medium">Sign in with Google</span>
                </button>
                <div className="hidden">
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
                      className="w-4 h-4 border-gray-300 rounded text-primary focus:ring-primary"
                    />
                    <label htmlFor="remember" className="text-sm text-gray-700">
                      Remember me
                    </label>
                  </div>
                  <a href="#" className="text-sm text-blue-600 hover:underline transition-colors">
                    Forget password?
                  </a>
                </div>

                {/* Login Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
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
                  onClick={() => {
                    const googleLoginButton = document.querySelector('[aria-labelledby]') as HTMLElement;
                    if (googleLoginButton) googleLoginButton.click();
                  }}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300 bg-white text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.9895 10.1871C19.9895 9.36767 19.9214 8.76973 19.7742 8.14966H10.1992V11.848H15.8195C15.7062 12.7671 15.0943 14.1512 13.7346 15.0813L13.7155 15.2051L16.7429 17.4969L16.9527 17.5174C18.8789 15.7789 19.9895 13.221 19.9895 10.1871Z" fill="#4285F4" />
                    <path d="M10.1993 19.9313C12.9527 19.9313 15.2643 19.0454 16.9527 17.5174L13.7346 15.0813C12.8734 15.6682 11.7176 16.0779 10.1993 16.0779C7.50243 16.0779 5.21352 14.3395 4.39759 11.9366L4.27799 11.9465L1.13003 14.3273L1.08887 14.4391C2.76588 17.6945 6.21061 19.9313 10.1993 19.9313Z" fill="#34A853" />
                    <path d="M4.39748 11.9366C4.18219 11.3166 4.05759 10.6521 4.05759 9.96565C4.05759 9.27909 4.18219 8.61473 4.38615 7.99466L4.38045 7.8626L1.19304 5.44366L1.08875 5.49214C0.397576 6.84305 0.000976562 8.36008 0.000976562 9.96565C0.000976562 11.5712 0.397576 13.0882 1.08875 14.4391L4.39748 11.9366Z" fill="#FBBC05" />
                    <path d="M10.1993 3.85336C12.1142 3.85336 13.406 4.66168 14.1425 5.33717L17.0207 2.59107C15.253 0.985496 12.9527 0 10.1993 0C6.2106 0 2.76588 2.23672 1.08887 5.49214L4.38626 7.99466C5.21352 5.59183 7.50242 3.85336 10.1993 3.85336Z" fill="#EB4335" />
                  </svg>
                  <span className="text-sm font-medium">Sign up with Google</span>
                </button>
                <div className="hidden">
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

                {/* Sign Up Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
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
