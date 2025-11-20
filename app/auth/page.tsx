"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { apiClient, API_ENDPOINTS, LoginRequest, SignupRequest, AuthResponse } from "@/api";
import { setAuthToken, setUser, validateToken, isAuthenticated } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";

export default function LoginPage() {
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
  const [username, setUsername] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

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

        // Navigate to dashboard
        router.push("/dashboard");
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
          username,
          password: signupPassword,
        } as SignupRequest
      );

      // Decode token and check expiration
      const decoded = validateToken(response.data.token);
      if (decoded) {
        // Store token and user data
        setAuthToken(response.data.token);
        setUser(response.data.user);

        // Navigate to dashboard
        router.push("/dashboard");
      } else {
        setError("Token is expired");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return <Loader message="Checking authentication..." />;
  }

  return (
    <div className="bg-white h-screen flex text-black">
      <div className="max-[1100px]:hidden w-full bg-primary relative overflow-hidden flex justify-center items-center">
        <div className="border-6 border-white rounded-full h-[400px] w-[400px] absolute bottom-[-180px] right-[-190px]"></div>
        <div className="border-6 border-white/30 rounded-full h-[400px] w-[400px] absolute top-[-250px] left-[-250px]"></div>
        <div className="h-full max-h-[700px] min-[700px]:pt-10 relative">
          <div>
            {" "}
            <h1 className="text-white font-bold text-[60px]/20 max-w-[500px]">
              Welcome to our Dashboard
            </h1>
            <p className="text-white/60 max-w-[400px]">
              pepcut gives you the blocks & components you need to create a
              truly professional website.
            </p>
          </div>

          <div className="space-y-4 absolute bottom-0 min-[700px]:pb-10">
            <img src="/images/icons/review.png" alt="Review Icon" />
            <p className="text-white max-w-[400px]">
              "We love pepcut! Our company was using it for daily operations, so
              it helped us get more revenue and focus on what’s important while
              other things were handled by pepcut."
            </p>
            <div className="flex gap-4">
              <div className="bg-white rounded-full h-12 w-12"></div>
              <div>
                <p className="text-white"> John Doe</p>
                <p className="text-white/60 text-sm">CEO of Example Corp</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full flex justify-center items-center">
        <div className="space-y-8 w-full max-w-md px-6">
          <div className="space-y-2">
            <p className="text-center font-bold text-[42px] text-black">{login ? "Login Pepcut" : "Sign Up Pepcut"}</p>
            <div className="flex justify-center">
              <p className="max-w-[400px] text-center w-full text-black/60">
                Pepcut gives you all the business tools that your brand needs to shine
              </p>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}
          </div>

          {login ? (<form onSubmit={handleLogin} className="space-y-6">
            {/* Email Input */}
            <div>
              <input
                id="email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full outline-hidden px-4 py-3 border border-gray-200 bg-gray-50 text-black placeholder:text-gray-400 rounded-lg text-sm"
                placeholder="Email address"
                required
              />
            </div>

            {/* Password Input */}
            <div>
              <div className="flex gap-2 px-4 py-3 border border-gray-200 bg-gray-50 rounded-lg text-sm">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full outline-hidden bg-transparent text-black placeholder:text-gray-400"
                  placeholder="Password"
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
            <div className="flex items-center justify-end">
              {/* <div className="flex items-center gap-2">
                <input
                  id="remember"
                  type="checkbox"
                  className="w-4 h-4 border-gray-300 rounded"
                />
                <label htmlFor="remember" className="text-sm text-gray-700">
                  Remember me
                </label>
              </div> */}
              <a href="#" className="text-sm text-blue-600 hover:underline transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Logging in..." : "Login"}
            </button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">or</span>
              </div>
            </div>

            {/* Social Login Buttons */}
            <div className="flex gap-4 justify-center">
              <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                <svg className="w-6 h-6" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              </button>
              <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                <svg
                  className="w-6 h-6"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z"
                    fill="#1877F2"
                  />
                </svg>
              </button>
              <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                <svg
                  className="w-6 h-6"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                </svg>
              </button>
            </div>

            {/* Create Account Link */}
            <p className="text-center text-sm text-gray-600 flex justify-center gap-1">
              Don't have an account?{" "}
              <span onClick={() => setLogin(false)} className="text-blue-600 hover:underline font-medium hover:cursor-pointer transition-colors">
                Create free account
              </span>
            </p>
          </form>) : (

            // Sign Up Form
            <form onSubmit={handleSignup} className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-1">
                  <input
                    id="firstName"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full outline-hidden px-4 py-3 border border-gray-200 bg-gray-50 text-black placeholder:text-gray-400 rounded-lg text-sm"
                    placeholder="First Name"
                    required
                  />
                </div>

                <div className="flex-1">
                  <input
                    id="lastName"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full outline-hidden px-4 py-3 border border-gray-200 bg-gray-50 text-black placeholder:text-gray-400 rounded-lg text-sm"
                    placeholder="Last Name"
                    required
                  />
                </div>
              </div>
              <div>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full outline-hidden px-4 py-3 border border-gray-200 bg-gray-50 text-black placeholder:text-gray-400 rounded-lg text-sm"
                  placeholder="Username"
                  required
                />
              </div>
              <div>
                <input
                  id="email"
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full outline-hidden px-4 py-3 border border-gray-200 bg-gray-50 text-black placeholder:text-gray-400 rounded-lg text-sm"
                  placeholder="Email address"
                  required
                />
              </div>

              {/* Password Input */}
              <div>
                <div className="flex gap-2 px-4 py-3 border border-gray-200 bg-gray-50 rounded-lg">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    className="w-full outline-hidden text-sm bg-transparent text-black placeholder:text-gray-400"
                    placeholder="Password"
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
                className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Signing up..." : "Sign Up"}
              </button>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">or</span>
                </div>
              </div>

              {/* Social Login Buttons */}
              <div className="flex gap-4 justify-center">
                <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  <svg className="w-6 h-6" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                </button>
                <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path
                      d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z"
                      fill="#1877F2"
                    />
                  </svg>
                </button>
                <button className="p-3 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors">
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                </button>
              </div>

              {/* Login Link */}
              <p className="text-center text-sm text-gray-600 flex justify-center gap-1">
                Already have an account?{" "}
                <span onClick={() => setLogin(true)} className="text-blue-600 hover:underline font-medium hover:cursor-pointer transition-colors">
                  Login
                </span>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}