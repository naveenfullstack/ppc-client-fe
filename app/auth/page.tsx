"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const page = searchParams.get("page");

  const [login, setLogin] = useState(page !== "signup");
  const [showPassword, setShowPassword] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (page === "signup") {
      setLogin(false);
    } else {
      setLogin(true);
    }
  }, [page]);

  useEffect(() => {
    // Load dark mode preference from localStorage
    const savedMode = localStorage.getItem("darkMode");
    if (savedMode === "true") {
      setDarkMode(true);
    }
  }, []);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("darkMode", newMode.toString());
  };

  return (
    <div className={`${darkMode ? "bg-gray-900" : "bg-white"} h-screen flex ${darkMode ? "text-white" : "text-black"} transition-colors duration-300`}>
      {/* Dark Mode Toggle */}
      <button
        onClick={toggleDarkMode}
        className={`fixed top-6 right-6 z-50 p-3 rounded-xl ${darkMode
            ? "bg-gray-800 hover:bg-gray-700 text-yellow-400"
            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
          } transition-all duration-200 shadow-lg`}
        aria-label="Toggle dark mode"
      >
        {darkMode ? (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
          </svg>
        )}
      </button>

      <div className={`max-[1100px]:hidden w-full ${darkMode ? "bg-gray-800" : "bg-primary"} relative overflow-hidden flex justify-center items-center transition-colors duration-300`}>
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
            <p className={`text-center font-bold text-[42px] ${darkMode ? "text-white" : "text-black"}`}>{login ? "Login Pepcut" : "Sign Up Pepcut"}</p>
            <div className="flex justify-center">
              <p className={`max-w-[400px] text-center w-full ${darkMode ? "text-gray-400" : "text-black/60"}`}>
                Pepcut gives you all the business tools that your brand needs to shine
              </p>
            </div>
          </div>

          {login ? (<div className="space-y-6">
            {/* Email Input */}
            <div>
              <input
                id="email"
                type="email"
                className={`w-full outline-hidden px-4 py-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800 text-white placeholder:text-gray-500"
                    : "border-gray-200 bg-gray-50 text-black placeholder:text-gray-400"
                  } rounded-lg text-sm transition-colors duration-200`}
                placeholder="Email address"
              />
            </div>

            {/* Password Input */}
            <div>
              <div className={`flex gap-2 px-4 py-3 border ${darkMode
                  ? "border-gray-700 bg-gray-800"
                  : "border-gray-200 bg-gray-50"
                } rounded-lg text-sm transition-colors duration-200`}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className={`w-full outline-hidden bg-transparent ${darkMode ? "text-white placeholder:text-gray-500" : "text-black placeholder:text-gray-400"
                    }`}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`${darkMode ? "text-gray-400 hover:text-gray-200" : "text-gray-500 hover:text-gray-700"} hover:cursor-pointer transition-colors`}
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
                  className={`w-4 h-4 border-gray-300 rounded ${darkMode ? "bg-gray-800 border-gray-600" : ""}`}
                />
                <label htmlFor="remember" className={`text-sm ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
                  Remember me
                </label>
              </div>
              <a href="#" className={`text-sm ${darkMode ? "text-blue-400 hover:text-blue-300" : "text-blue-600 hover:underline"} transition-colors`}>
                Forgot password?
              </a>
            </div>

            {/* Login Button */}
            <button className={`w-full ${darkMode
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-primary hover:bg-[#1e40af]"
              } text-white font-medium py-3 rounded-lg transition-colors`}>
              Login
            </button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className={`w-full border-t ${darkMode ? "border-gray-700" : "border-gray-200"}`}></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className={`px-2 ${darkMode ? "bg-gray-900 text-gray-500" : "bg-white text-gray-500"}`}>or</span>
              </div>
            </div>

            {/* Social Login Buttons */}
            <div className="flex gap-4 justify-center">
              <button className={`p-3 border ${darkMode
                  ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                  : "border-gray-200 hover:bg-gray-50"
                } rounded-lg transition-colors`}>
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
              <button className={`p-3 border ${darkMode
                  ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                  : "border-gray-200 hover:bg-gray-50"
                } rounded-lg transition-colors`}>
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
              <button className={`p-3 border ${darkMode
                  ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                  : "border-gray-200 hover:bg-gray-50"
                } rounded-lg transition-colors`}>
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
            <p className={`text-center text-sm ${darkMode ? "text-gray-400" : "text-gray-600"} flex justify-center gap-1`}>
              Don't have an account?{" "}
              <p onClick={() => setLogin(false)} className={`${darkMode ? "text-blue-400 hover:text-blue-300" : "text-blue-600 hover:underline"
                } font-medium hover:cursor-pointer transition-colors`}>
                Create free account
              </p>
            </p>
          </div>) : (

            // Sign Up Form
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-1">
                  <input
                    id="firstName"
                    type="text"
                    className={`w-full outline-hidden px-4 py-3 border ${darkMode
                        ? "border-gray-700 bg-gray-800 text-white placeholder:text-gray-500"
                        : "border-gray-200 bg-gray-50 text-black placeholder:text-gray-400"
                      } rounded-lg text-sm transition-colors duration-200`}
                    placeholder="First Name"
                  />
                </div>

                <div className="flex-1">
                  <input
                    id="lastName"
                    type="text"
                    className={`w-full outline-hidden px-4 py-3 border ${darkMode
                        ? "border-gray-700 bg-gray-800 text-white placeholder:text-gray-500"
                        : "border-gray-200 bg-gray-50 text-black placeholder:text-gray-400"
                      } rounded-lg text-sm transition-colors duration-200`}
                    placeholder="Last Name"
                  />
                </div>
              </div>
              <div>
                <input
                  id="email"
                  type="email"
                  className={`w-full outline-hidden px-4 py-3 border ${darkMode
                      ? "border-gray-700 bg-gray-800 text-white placeholder:text-gray-500"
                      : "border-gray-200 bg-gray-50 text-black placeholder:text-gray-400"
                    } rounded-lg text-sm transition-colors duration-200`}
                  placeholder="Email address"
                />
              </div>

              {/* Password Input */}
              <div>
                <div className={`flex gap-2 px-4 py-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800"
                    : "border-gray-200 bg-gray-50"
                  } rounded-lg transition-colors duration-200`}>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={`w-full outline-hidden text-sm bg-transparent ${darkMode ? "text-white placeholder:text-gray-500" : "text-black placeholder:text-gray-400"
                      }`}
                    placeholder="Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`${darkMode ? "text-gray-400 hover:text-gray-200" : "text-gray-500 hover:text-gray-700"} hover:cursor-pointer transition-colors`}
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
              <button className={`w-full ${darkMode
                  ? "bg-blue-600 hover:bg-blue-700"
                  : "bg-primary hover:bg-[#1e40af]"
                } text-white font-medium py-3 rounded-lg transition-colors`}>
                Sign Up
              </button>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className={`w-full border-t ${darkMode ? "border-gray-700" : "border-gray-200"}`}></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className={`px-2 ${darkMode ? "bg-gray-900 text-gray-500" : "bg-white text-gray-500"}`}>or</span>
                </div>
              </div>

              {/* Social Login Buttons */}
              <div className="flex gap-4 justify-center">
                <button className={`p-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                    : "border-gray-200 hover:bg-gray-50"
                  } rounded-lg transition-colors`}>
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
                <button className={`p-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                    : "border-gray-200 hover:bg-gray-50"
                  } rounded-lg transition-colors`}>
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
                <button className={`p-3 border ${darkMode
                    ? "border-gray-700 bg-gray-800 hover:bg-gray-700"
                    : "border-gray-200 hover:bg-gray-50"
                  } rounded-lg transition-colors`}>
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
              <p className={`text-center text-sm ${darkMode ? "text-gray-400" : "text-gray-600"} flex justify-center gap-1`}>
                Already have an account?{" "}
                <p onClick={() => setLogin(true)} className={`${darkMode ? "text-blue-400 hover:text-blue-300" : "text-blue-600 hover:underline"
                  } font-medium hover:cursor-pointer transition-colors`}>
                  Login
                </p>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}