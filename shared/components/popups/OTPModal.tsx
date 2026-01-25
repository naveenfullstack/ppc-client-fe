"use client";

import { useState, useRef, useEffect } from 'react';
import { AiOutlineLoading3Quarters } from 'react-icons/ai';

interface OTPModalProps {
    isOpen: boolean;
    onClose: () => void;
    onVerify: (otp: string) => Promise<void>;
    onResend?: () => Promise<void>;
    title?: string;
    description?: string;
    logo?: React.ReactNode;
}

export default function OTPModal({
    isOpen,
    onClose,
    onVerify,
    onResend,
    title = "Verify OTP",
    description = "Enter the 6-digit code sent to your email",
    logo
}: OTPModalProps) {
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [countdown, setCountdown] = useState(0); // Start at 0, will be set to 300 after first send
    const [canResend, setCanResend] = useState(true); // Initially available
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        if (isOpen && inputRefs.current[0]) {
            // Small delay to ensure modal is rendered
            setTimeout(() => {
                inputRefs.current[0]?.focus();
            }, 100);
        }
    }, [isOpen]);

    // Countdown timer
    useEffect(() => {
        if (!isOpen || countdown === 0) return;

        const timer = setTimeout(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    setCanResend(true);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearTimeout(timer);
    }, [countdown, isOpen]);

    // Format countdown as MM:SS
    const formatCountdown = (seconds: number) => {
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
                // Small delay to show the last digit before submitting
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
            // Auto-submit after paste
            setTimeout(() => {
                handleVerify(pastedData);
            }, 100);
        }
    };

    const handleVerify = async (otpString?: string) => {
        const otpValue = otpString || otp.join('');
        if (otpValue.length !== 6) return;

        setLoading(true);
        try {
            await onVerify(otpValue);
            // Reset OTP on success
            setOtp(['', '', '', '', '', '']);
        } catch (error) {
            // Keep modal open on error, don't reset OTP
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (!onResend || (!canResend && countdown > 0)) return;

        setResending(true);
        setOtp(['', '', '', '', '', '']); // Clear OTP fields
        try {
            await onResend();
            // Start countdown after successful send
            setCountdown(300); // 5 minutes
            setCanResend(false);
        } catch (error) {
            // If error, allow immediate retry
            setCanResend(true);
        } finally {
            setResending(false);
            inputRefs.current[0]?.focus();
        }
    };

    const handleClose = () => {
        if (loading || resending) return;
        setOtp(['', '', '', '', '', '']);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 space-y-6">
                {/* Header */}
                <div className="text-center space-y-2">
                    {logo || (
                        <div className="mx-auto w-16 h-16 mb-4 flex items-center justify-center">
                            <img
                                src="/images/logo/fav-fav.png"
                                alt="Logo"
                                className="w-16 h-16 rounded-lg"
                            />
                        </div>
                    )}
                    <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
                    <p className="text-sm text-gray-600">{description}</p>
                </div>

                {/* OTP Input */}
                <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700 text-center">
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
                                className="w-12 h-12 text-center text-lg font-semibold border-2 border-gray-300 rounded-lg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-gray-50 disabled:cursor-not-allowed transition-colors"
                            />
                        ))}
                    </div>
                </div>

                {/* Verify Button */}
                <button
                    onClick={() => handleVerify()}
                    disabled={otp.join('').length !== 6 || loading || resending}
                    className="w-full py-3 bg-primary text-white font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading && <AiOutlineLoading3Quarters className="animate-spin" />}
                    Verify Code
                </button>

                {/* Resend Link */}
                {onResend && (
                    <div className="text-center">
                        {canResend || countdown === 0 ? (
                            <>
                                <span className="text-sm text-gray-600">Didn't receive the code? </span>
                                <button
                                    onClick={handleResend}
                                    disabled={loading || resending}
                                    className="text-sm text-primary font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {resending ? 'Sending...' : countdown === 0 ? 'Send Code' : 'Resend'}
                                </button>
                            </>
                        ) : (
                            <p className="text-sm text-gray-500">
                                Resend available in {formatCountdown(countdown)}
                            </p>
                        )}
                    </div>
                )}

                {/* Cancel Button */}
                <button
                    onClick={handleClose}
                    disabled={loading || resending}
                    className="w-full py-2 text-gray-600 font-medium hover:text-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}
