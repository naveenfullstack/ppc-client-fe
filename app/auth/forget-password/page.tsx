"use client";

import { useState, useRef, Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Loader from "@/shared/components/loaders/Loader";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import AuthCarousel from "../../../shared/components/AuthCarousel";

function ForgetPasswordContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const resetToken = searchParams.get("resetToken");
    const verifyToken = searchParams.get("verifyToken");

    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [timeRemaining, setTimeRemaining] = useState(0); // 5 minutes in seconds
    const [canResend, setCanResend] = useState(true);

    // Refs for OTP inputs
    const otpRefs = [
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
        useRef<HTMLInputElement>(null),
    ];

    // Determine current step
    const getCurrentStep = () => {
        if (verifyToken) return "reset-password";
        if (resetToken) return "verify-otp";
        return "forget-password";
    };

    const currentStep = getCurrentStep();

    // Timer countdown for OTP expiry
    useEffect(() => {
        if (currentStep === "verify-otp" && timeRemaining > 0) {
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
    }, [currentStep, timeRemaining]);

    // Format time as MM:SS
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleSendResetEmail = async (e?: React.FormEvent, isResend = false) => {
        if (e) e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        try {
            const response = await apiClient.post(API_ENDPOINTS.PASSWORD_RESET_REQUEST, { email });
            const newResetToken = response.data.resetToken;

            if (isResend) {
                setSuccess("Verification code resent successfully! Please check your email.");
                // Reset timer and OTP
                setTimeRemaining(300);
                setCanResend(false);
                setOtp(["", "", "", "", "", ""]);
                // Update URL with new resetToken to handle the 15-minute token expiration
                router.replace(`/auth/forget-password?resetToken=${newResetToken}`);
            } else {
                setSuccess("We've sent a verification code to your email address. Please check your inbox.");
                setTimeout(() => {
                    router.push(`/auth/forget-password?resetToken=${newResetToken}`);
                }, 2000);
            }
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.response?.data?.message || "Unable to send reset code. Please check your email and try again.";
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        const otpValue = otp.join("");
        if (otpValue.length !== 6) {
            setError("Please enter all 6 digits");
            setLoading(false);
            return;
        }

        try {
            const response = await apiClient.post(API_ENDPOINTS.PASSWORD_RESET_CONFIRM, {
                resetToken,
                otp: otpValue
            });
            const verifiedToken = response.data.verifiedToken;
            setSuccess("Code verified successfully! You can now reset your password.");
            setTimeout(() => {
                router.push(`/auth/forget-password?verifyToken=${verifiedToken}`);
            }, 1500);
        } catch (err: any) {
            setError(err.response?.data?.message || "Invalid verification code. Please check and try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match. Please make sure both passwords are identical.");
            return;
        }

        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters long for security.");
            return;
        }

        setLoading(true);

        try {
            await apiClient.post(API_ENDPOINTS.PASSWORD_RESET, {
                verifiedToken: verifyToken,
                password: newPassword
            });
            setSuccess("Your password has been reset successfully! Redirecting to login...");
            setTimeout(() => {
                router.push("/auth");
            }, 2000);
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || "Unable to reset password. Please try again or request a new code.");
        } finally {
            setLoading(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        // Only allow numbers
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Auto-focus next input
        if (value && index < 5) {
            otpRefs[index + 1].current?.focus();
        }

        // Auto-submit when last digit is entered
        if (value && index === 5) {
            const completeOtp = [...newOtp];
            completeOtp[5] = value;
            const otpValue = completeOtp.join("");

            if (otpValue.length === 6) {
                // Trigger verification automatically
                setTimeout(async () => {
                    setError("");
                    setSuccess("");
                    setLoading(true);

                    try {
                        const response = await apiClient.post(API_ENDPOINTS.PASSWORD_RESET_CONFIRM, {
                            resetToken,
                            otp: otpValue
                        });
                        const verifiedToken = response.data.verifiedToken;
                        setSuccess("Code verified successfully! You can now reset your password.");
                        setTimeout(() => {
                            router.push(`/auth/forget-password?verifyToken=${verifiedToken}`);
                        }, 1500);
                    } catch (err: any) {
                        setError(err.response?.data?.message || "Invalid verification code. Please check and try again.");
                    } finally {
                        setLoading(false);
                    }
                }, 100);
            }
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            otpRefs[index - 1].current?.focus();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").slice(0, 6);
        const newOtp = pastedData.split("").slice(0, 6);

        setOtp([
            newOtp[0] || "",
            newOtp[1] || "",
            newOtp[2] || "",
            newOtp[3] || "",
            newOtp[4] || "",
            newOtp[5] || "",
        ]);

        // Focus last filled input
        const lastIndex = Math.min(newOtp.length, 5);
        otpRefs[lastIndex].current?.focus();
    };

    return (
        <div className="bg-white min-h-screen flex text-black">
            <AuthCarousel />

            {/* Right Side - Form Content */}
            <div className="w-full flex justify-center items-center py-12 px-6">
                <div className="w-full max-w-md space-y-8">
                    <div className="space-y-2">
                        <div className="flex justify-center mb-4">
                            <img src="../../favicon.ico" alt="Pepcut Logo" className="h-12 w-auto" />
                        </div>
                        <p className="text-center font-bold text-2xl text-gray-900">
                            {currentStep === "forget-password" && "Forget Password"}
                            {currentStep === "verify-otp" && "Verify OTP"}
                            {currentStep === "reset-password" && "Reset Password"}
                        </p>
                        <p className="text-center text-sm text-gray-600">
                            {currentStep === "forget-password" && "Enter your email to receive a password reset code"}
                            {currentStep === "verify-otp" && "Enter the 6-digit code sent to your email"}
                            {currentStep === "reset-password" && "Enter your new password"}
                        </p>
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

                    {/* Forget Password Form */}
                    {currentStep === "forget-password" && (
                        <form onSubmit={handleSendResetEmail} className="space-y-5">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Email*
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full outline-none px-4 py-2.5 border border-gray-300 bg-white text-gray-900 placeholder:text-gray-400 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                                    placeholder="mail@website.com"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                            >
                                {loading ? "Sending..." : "Send Reset Code"}
                            </button>

                            <p className="text-center text-sm text-gray-600">
                                Remember your password?{" "}
                                <span
                                    onClick={() => router.push("/auth")}
                                    className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors"
                                >
                                    Back to Login
                                </span>
                            </p>
                        </form>
                    )}

                    {/* OTP Verification Form */}
                    {currentStep === "verify-otp" && (
                        <form onSubmit={handleVerifyOTP} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                                    Enter 6-Digit Code
                                </label>
                                <div className="flex justify-center gap-2">
                                    {otp.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={otpRefs[index]}
                                            type="text"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            onPaste={index === 0 ? handleOtpPaste : undefined}
                                            className="w-12 h-12 text-center text-lg font-semibold border border-gray-300 bg-white text-gray-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                                        />
                                    ))}
                                </div>
                                <div className="text-center mt-3">
                                    {timeRemaining > 0 && (
                                        <p className="text-sm text-gray-600">
                                            Resend again in: <span className="font-semibold text-primary">{formatTime(timeRemaining)}</span>
                                        </p>
                                    )}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                            >
                                {loading ? "Verifying..." : "Verify Code"}
                            </button>

                            <p className="text-center text-sm text-gray-600">
                                Didn't receive the code?{" "}
                                <button
                                    type="button"
                                    onClick={() => handleSendResetEmail(undefined, true)}
                                    disabled={loading || !canResend}
                                    className="text-primary hover:underline font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Resend
                                </button>
                            </p>

                            <p className="text-center text-sm text-gray-600">
                                <span
                                    onClick={() => router.push("/auth")}
                                    className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors"
                                >
                                    Back to Login
                                </span>
                            </p>
                        </form>
                    )}

                    {/* Reset Password Form */}
                    {currentStep === "reset-password" && (
                        <form onSubmit={handleResetPassword} className="space-y-5">
                            <div>
                                <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    New Password*
                                </label>
                                <div className="flex gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-lg text-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                                    <input
                                        id="new-password"
                                        type={showPassword ? "text" : "password"}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                                        placeholder="Min. 8 characters"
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

                            <div>
                                <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Confirm Password*
                                </label>
                                <div className="flex gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-lg text-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                                    <input
                                        id="confirm-password"
                                        type={showPassword ? "text" : "password"}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full outline-none bg-transparent text-gray-900 placeholder:text-gray-400"
                                        placeholder="Confirm your password"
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

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-primary hover:bg-[#1e40af] text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                            >
                                {loading ? "Resetting..." : "Reset Password"}
                            </button>

                            <p className="text-center text-sm text-gray-600">
                                <span
                                    onClick={() => router.push("/auth")}
                                    className="text-primary hover:underline font-medium hover:cursor-pointer transition-colors"
                                >
                                    Back to Login
                                </span>
                            </p>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function ForgetPasswordPage() {
    return (
        <Suspense fallback={<Loader />}>
            <ForgetPasswordContent />
        </Suspense>
    );
}
