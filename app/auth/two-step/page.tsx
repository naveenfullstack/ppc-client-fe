"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthCarousel from "@/shared/components/AuthCarousel";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { setAuthToken, setUser, validateToken } from "@/shared/utils/auth";
import axios from "axios";

export default function TwoStepVerification() {
    const router = useRouter();
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [timeRemaining, setTimeRemaining] = useState(0);
    const [canResend, setCanResend] = useState(true);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        // Check if tempToken exists, if not redirect to login
        const tempToken = sessionStorage.getItem('tempToken');
        if (!tempToken) {
            setError("Session expired. Please login again.");
            setTimeout(() => router.push('/auth'), 2000);
            return;
        }

        // Auto-focus first input on mount
        if (inputRefs.current[0]) {
            inputRefs.current[0]?.focus();
        }
    }, [router]);

    // Timer countdown
    useEffect(() => {
        if (timeRemaining > 0) {
            const timer = setInterval(() => {
                setTimeRemaining((prev) => {
                    if (prev <= 1) {
                        setCanResend(true);
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            return () => clearInterval(timer);
        }
    }, [timeRemaining]);

    // Format time as MM:SS
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleChange = (index: number, value: string) => {
        // Only allow numbers
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Move to next input if value is entered
        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto-submit when all 6 digits are filled
        if (value && index === 5) {
            const otpString = newOtp.join('');
            if (otpString.length === 6) {
                setTimeout(() => {
                    handleVerify(otpString);
                }, 100);
            }
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim();

        // Only process if it's 6 digits
        if (/^\d{6}$/.test(pastedData)) {
            const newOtp = pastedData.split('');
            setOtp(newOtp);
            inputRefs.current[5]?.focus();
            setTimeout(() => {
                handleVerify(pastedData);
            }, 100);
        }
    };

    const handleVerify = async (otpString?: string) => {
        const otpValue = otpString || otp.join('');
        if (otpValue.length !== 6) {
            setError("Please enter all 6 digits");
            return;
        }

        setLoading(true);
        setError("");
        setSuccess("");
        try {
            // Get tempToken from sessionStorage
            const tempToken = sessionStorage.getItem('tempToken');
            const rememberMe = sessionStorage.getItem('rememberMe') === 'true';

            if (!tempToken) {
                setError("Session expired. Please login again.");
                setTimeout(() => router.push('/auth'), 2000);
                return;
            }

            // Step 1: Verify OTP with tempToken as Bearer
            const verifyResponse = await axios.post(
                API_ENDPOINTS.LOGGED_VERIFY_OTP,
                { otp: otpValue },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'apiKey': process.env.NEXT_PUBLIC_API_KEY || 'key-2025',
                        'clientId': process.env.NEXT_PUBLIC_CLIENT_ID || 'web-app',
                        'Authorization': `Bearer ${tempToken}`
                    }
                }
            );

            const verifyToken = verifyResponse.data.token;

            // Step 2: Complete two-step login with verifyToken
            const loginResponse = await axios.post(
                API_ENDPOINTS.TWO_STEP_LOGIN,
                {
                    verifyToken: verifyToken,
                    rememberMe: rememberMe
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'apiKey': process.env.NEXT_PUBLIC_API_KEY || 'key-2025',
                        'clientId': process.env.NEXT_PUBLIC_CLIENT_ID || 'web-app',
                        'Authorization': `Bearer ${tempToken}`
                    }
                }
            );

            // Validate and store final token
            const decoded = validateToken(loginResponse.data.token);
            if (decoded) {
                // Store token and user data
                setAuthToken(loginResponse.data.token);
                setUser(loginResponse.data.user);

                // Clear session storage
                sessionStorage.removeItem('tempToken');
                sessionStorage.removeItem('rememberMe');
                
                const navigateTo = sessionStorage.getItem('navigateTo');
                sessionStorage.removeItem('navigateTo');

                setSuccess("Code verified successfully! Redirecting...");
                setTimeout(() => {
                    // Check if user has workspaces
                    if (!loginResponse.data.user.workspaces || loginResponse.data.user.workspaces.length === 0) {
                        router.push(navigateTo || "/dashboard/create-a-workspace");
                    } else {
                        router.push(navigateTo || "/dashboard");
                    }
                }, 1500);
            } else {
                setError("Token is expired");
            }
        } catch (error: any) {
            setError(error.response?.data?.message || "Invalid verification code. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setResending(true);
        setOtp(['', '', '', '', '', '']);
        setError("");
        setSuccess("");
        try {
            // Get tempToken from sessionStorage
            const tempToken = sessionStorage.getItem('tempToken');

            if (!tempToken) {
                setError("Session expired. Please login again.");
                setTimeout(() => router.push('/auth'), 2000);
                return;
            }

            // Resend OTP with tempToken as Bearer
            await axios.post(
                API_ENDPOINTS.LOGGED_SEND_OTP,
                {},
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'apiKey': process.env.NEXT_PUBLIC_API_KEY || 'key-2025',
                        'clientId': process.env.NEXT_PUBLIC_CLIENT_ID || 'web-app',
                        'Authorization': `Bearer ${tempToken}`
                    }
                }
            );

            setSuccess("Verification code resent successfully! Please check your email.");
            setTimeRemaining(300); // 5 minutes
            setCanResend(false);
        } catch (error: any) {
            setError(error.response?.data?.message || "Failed to resend code. Please try again.");
        } finally {
            setResending(false);
            inputRefs.current[0]?.focus();
        }
    };

    const handleBackToLogin = () => {
        router.push('/auth');
    };

    return (
        <div className="bg-white min-h-screen flex text-black">
            {/* Left Side - Auth Carousel */}
            <AuthCarousel />

            {/* Right Side - OTP Form */}
            <div className="w-full flex justify-center items-center py-12 px-6">
                <div className="w-full max-w-md space-y-8">
                    <div className="space-y-2">
                        {/* Logo */}
                        <div className="flex justify-center mb-4">
                            <img src="../../favicon.ico" alt="Pepcut Logo" className="h-12 w-auto" />
                        </div>

                        {/* Header */}
                        <p className="text-center font-bold text-2xl text-gray-900">Verify OTP</p>
                        <p className="text-center text-sm text-gray-600">
                            Enter the 6-digit code sent to your email
                        </p>

                        {/* Error/Success Messages */}
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs">
                                {error}
                            </div>
                        )}
                        {success && (
                            <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-xs">
                                {success}
                            </div>
                        )}
                    </div>

                    {/* OTP Form */}
                    <div className="space-y-5">
                        {/* OTP Input */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                                Enter 6-Digit Code
                            </label>
                            <div className="flex justify-center gap-2">
                                {otp.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={(el) => { inputRefs.current[index] = el; }}
                                        type="text"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleChange(index, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(index, e)}
                                        onPaste={index === 0 ? handlePaste : undefined}
                                        disabled={loading || resending}
                                        className="w-12 h-12 text-center text-lg font-semibold border border-gray-300 bg-white text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                                    />
                                ))}
                            </div>
                            {timeRemaining > 0 && (
                                <div className="text-center mt-3">
                                    <p className="text-sm text-gray-500">
                                        Code expires in <span className="font-semibold text-primary">{formatTime(timeRemaining)}</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Verify Button */}
                        <button
                            onClick={() => handleVerify()}
                            disabled={otp.join('').length !== 6 || loading || resending}
                            className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                        >
                            {loading ? "Verifying..." : "Verify Code"}
                        </button>

                        {/* Resend Link */}
                        <p className="text-center text-sm text-gray-600">
                            Didn't receive the code?{" "}
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={loading || resending || !canResend}
                                className="text-primary hover:underline font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {resending ? "Sending..." : "Resend"}
                            </button>
                        </p>

                        {/* Back to Login */}
                        <p className="text-center text-sm text-gray-600">
                            <span
                                onClick={handleBackToLogin}
                                className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors"
                            >
                                Back to Login
                            </span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
