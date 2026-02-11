"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import { IoCardOutline, IoLogoPaypal, IoWalletOutline } from "react-icons/io5";
import { SiBitcoin } from "react-icons/si";
import { BsBank } from "react-icons/bs";

function CheckoutPageContent() {
    const searchParams = useSearchParams();

    // Extract query parameters
    const workspaceId = searchParams.get('workspaceId');
    const subscriptionId = searchParams.get('subscriptionId');
    const isAnnual = searchParams.get('isAnnual') === 'true';
    const billingId = searchParams.get('billingId');
    const planId = searchParams.get('planId');
    const appId = searchParams.get('appId');
    const assetId = searchParams.get('assetId');
    const s3Url = searchParams.get('s3Url');
    const workspaceName = searchParams.get('workspaceName');
    const currentPlanId = searchParams.get('currentPlanId');

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'card' | 'bank' | 'paypal' | 'coinbase'>('bank');
    const [selectedCard, setSelectedCard] = useState<string>('');
    const [couponCode, setCouponCode] = useState<string>('');
    const [appliedCoupons, setAppliedCoupons] = useState<string[]>(['WelcomeHome20']);
    const [useNewPayment, setUseNewPayment] = useState<boolean>(true);
    const [bankReceipt, setBankReceipt] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>(isAnnual ? 'annually' : 'monthly');

    const handleAddCoupon = () => {
        if (couponCode.trim() && !appliedCoupons.includes(couponCode.trim())) {
            setAppliedCoupons([...appliedCoupons, couponCode.trim()]);
            setCouponCode('');
        }
    };

    const handleRemoveCoupon = (code: string) => {
        setAppliedCoupons(appliedCoupons.filter(c => c !== code));
    };

    const handleOrderReview = () => {
        // Navigate based on selected payment method
        if (useNewPayment) {
            switch (selectedPaymentMethod) {
                case 'card':
                    window.location.href = '/checkout/card';
                    break;
                case 'bank':
                    window.location.href = '/checkout/bank';
                    break;
                case 'paypal':
                    window.location.href = '/checkout/paypal';
                    break;
                case 'coinbase':
                    window.location.href = '/checkout/crypto';
                    break;
            }
        } else {
            window.location.href = '/checkout/review';
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setBankReceipt(e.target.files[0]);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setBankReceipt(e.dataTransfer.files[0]);
        }
    };

    const handleRemoveReceipt = () => {
        setBankReceipt(null);
    };

    // Mock saved cards
    const savedCards = [
        { id: '1', last4: '5844', type: 'Visa', expiry: '12/25' },
        { id: '2', last4: '8671', type: 'Mastercard', expiry: '08/26' },
        { id: '3', last4: '1321', type: 'Visa', expiry: '03/27' }
    ];

    const paymentMethods = [
        { id: 'card', label: 'Credit/Debit Card', icon: <IoCardOutline className="w-5 h-5" /> },
        { id: 'bank', label: 'Bank Transfer', icon: <BsBank className="w-5 h-5" /> },
        { id: 'paypal', label: 'PayPal', icon: <IoLogoPaypal className="w-5 h-5" /> },
        { id: 'coinbase', label: 'Coinbase', icon: <SiBitcoin className="w-5 h-5" /> }
    ];

    // Check if at least one query parameter is provided
    const hasRequiredParams = planId || subscriptionId || appId || workspaceId || billingId || isAnnual;

    if (!hasRequiredParams) {
        return (
            <ProtectedRoute>
                <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-white rounded-lg border border-gray-200 p-6">
                        <div className="flex flex-col items-center text-center">
                            {/* Error Icon */}
                            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>

                            {/* Error Message */}
                            <h1 className="text-lg font-semibold text-gray-900 mb-2">Invalid Checkout Request</h1>
                            <p className="text-gray-600 mb-6 text-sm">
                                Required checkout information is missing.
                            </p>

                            {/* Action Button */}
                            <button
                                onClick={() => window.location.href = '/dashboard'}
                                className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                            >
                                Go to Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute>
            <div className="grid grid-cols-2 gap-0 text-black bg-gray-50 h-screen overflow-hidden">
                {/* Left - Billing & Payment Form */}
                <div className="w-full flex justify-end overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <div className="flex-1 p-6 max-w-3xl">
                        <div className="space-y-5">
                            {/* Header */}
                            <div className="mb-6">
                                <button className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                    <span className="text-sm font-medium">Back</span>
                                </button>
                                <h1 className="text-2xl font-bold text-gray-900 mb-2">Checkout</h1>
                                <p className="text-sm text-gray-600">Complete your purchase securely</p>
                            </div>

                            {/* Billing Cycle */}
                            <div className="bg-white rounded-lg border border-gray-200 p-5">
                                <h2 className="text-sm font-semibold text-gray-900 mb-2">Billing cycle</h2>
                                <p className="text-xs text-gray-500 mb-4">Pay annually for a 20% discount.</p>

                                <div className="grid grid-cols-2 gap-3">
                                    {/* Monthly Option */}
                                    <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition-all">
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="billingCycle"
                                                checked={billingCycle === 'monthly'}
                                                onChange={() => setBillingCycle('monthly')}
                                                className="w-4 h-4 text-blue-600"
                                            />
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900">Pay monthly</p>
                                                <p className="text-xs text-gray-500">$10.24 / month</p>
                                            </div>
                                        </div>
                                    </label>

                                    {/* Annual Option */}
                                    <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition-all">
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="radio"
                                                name="billingCycle"
                                                checked={billingCycle === 'annually'}
                                                onChange={() => setBillingCycle('annually')}
                                                className="w-4 h-4 text-blue-600"
                                            />
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="text-sm font-semibold text-gray-900">Pay annually</p>
                                                    <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-semibold rounded">Save 20%</span>
                                                </div>
                                                <p className="text-xs text-gray-500">$8.33 / month</p>
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            {/* Payment Method Selection */}
                            <div className="bg-white rounded-lg border border-gray-200 p-5">
                                <h2 className="text-sm font-semibold text-gray-900 mb-4">Choose how to pay</h2>

                                {/* Account Credits */}
                                {workspaceId && (
                                    <div className="mb-4">
                                        <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    className="w-4 h-4 text-blue-600"
                                                />
                                                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center shadow-sm">
                                                    <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900">Account Credits</p>
                                                    <p className="text-xs text-gray-500">$0.00 available</p>
                                                </div>
                                            </div>
                                        </label>
                                    </div>
                                )}

                                {/* Saved Payment Cards - 2 Column Grid */}
                                {workspaceId && (
                                    <div className="grid grid-cols-2 gap-3 mb-4">
                                        {/* Visa Card 1 */}
                                        <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    defaultChecked
                                                    className="w-4 h-4 text-blue-600"
                                                />
                                                <div className="w-10 h-7 bg-white rounded flex items-center justify-center border border-gray-300 overflow-hidden">
                                                    <img src="https://images.seeklogo.com/logo-png/29/1/visa-logo-png_seeklogo-299317.png" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">Visa •••• ••••</p>
                                                    <p className="text-xs text-gray-500">Expires 12/2028</p>
                                                </div>
                                            </div>
                                            <span className="px-2 py-0.5 bg-gray-900 text-white text-xs font-medium rounded">Default</span>
                                        </label>

                                        {/* Visa Card 2 */}
                                        <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer border border-gray-300 transition-all">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    className="w-4 h-4 text-blue-600"
                                                />
                                                <div className="w-10 h-7 bg-white rounded flex items-center justify-center shadow-sm border border-gray-100 overflow-hidden">
                                                    <img src="https://images.seeklogo.com/logo-png/29/1/visa-logo-png_seeklogo-299317.png" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">Visa •••• ••••</p>
                                                    <p className="text-xs text-gray-500">Expires 12/2028</p>
                                                </div>
                                            </div>
                                        </label>

                                        {/* Mastercard */}
                                        <label className="flex items-center justify-between p-4 border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-md transition-all">
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    className="w-4 h-4 text-blue-600"
                                                />
                                                <div className="w-10 h-7 bg-white rounded flex items-center justify-center shadow-sm border border-gray-100">
                                                    <svg className="h-5" viewBox="0 0 48 32" fill="none">
                                                        <circle cx="18" cy="16" r="8" fill="#EB001B" />
                                                        <circle cx="30" cy="16" r="8" fill="#F79E1B" />
                                                        <path d="M24 10c-1.5 1.2-2.4 3-2.4 5s.9 3.8 2.4 5c1.5-1.2 2.4-3 2.4-5s-.9-3.8-2.4-5z" fill="#FF5F00" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-gray-900">Mastercard •••• ••••</p>
                                                    <p className="text-xs text-gray-500">Expires 12/2028</p>
                                                </div>
                                            </div>
                                        </label>
                                    </div>
                                )}

                                {/* Add New Payment Method Button */}
                                {workspaceId && (
                                    <button
                                        onClick={() => setUseNewPayment(!useNewPayment)}
                                        className="w-full p-4 border-1 border-dashed border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        Add new payment method
                                    </button>
                                )}

                                {/* Payment Method Options */}
                                {useNewPayment && (
                                    <div className="mt-4 space-y-3">
                                        <p className="text-xs font-semibold text-gray-700 mb-3">Select payment method</p>

                                        {/* Bank Transfer */}
                                        <div>
                                            <label className="flex items-center p-3 bg-white border-1 border-gray-200 rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    checked={selectedPaymentMethod === 'bank'}
                                                    onChange={() => setSelectedPaymentMethod('bank')}
                                                    className="w-4 h-4 text-blue-600"
                                                />
                                                <div className="ml-3 flex items-center gap-3 flex-1">
                                                    <div className="w-8 h-8 bg-purple-100 rounded flex items-center justify-center">
                                                        <BsBank className="w-4 h-4 text-purple-600" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-semibold text-gray-900">Bank Transfer</p>
                                                        <p className="text-xs text-gray-500">Direct transfer from your bank account</p>
                                                    </div>
                                                </div>
                                            </label>

                                            {/* Bank Receipt Upload */}
                                            <div className="mt-3 p-4 bg-purple-50 rounded-lg border border-purple-200">
                                                <p className="text-xs font-semibold text-gray-700 mb-3">Upload Bank Transfer Receipt</p>

                                                {!bankReceipt ? (
                                                    <div
                                                        onDragOver={handleDragOver}
                                                        onDragLeave={handleDragLeave}
                                                        onDrop={handleDrop}
                                                        className={`relative border-1 border-dashed rounded-lg p-8 text-center transition-colors ${isDragging
                                                            ? 'border-blue-500 bg-blue-50'
                                                            : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-gray-50'
                                                            }`}
                                                    >
                                                        <input
                                                            type="file"
                                                            accept="image/png,image/jpeg,image/jpg,image/webp"
                                                            onChange={handleFileChange}
                                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                        />
                                                        <div className="flex flex-col items-center gap-2">
                                                            <svg className="w-12 h-12 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                                            </svg>
                                                            <p className="text-sm font-medium text-gray-700">
                                                                Drop your receipt here, or <span className="text-blue-600">browse</span>
                                                            </p>
                                                            <p className="text-xs text-gray-500">Supports: PNG, JPG, JPEG, WEBP</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="bg-white rounded-lg p-4 border border-gray-200">
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                                                                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                    </svg>
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-medium text-gray-900">{bankReceipt.name}</p>
                                                                    <p className="text-xs text-gray-500">{(bankReceipt.size / 1024).toFixed(2)} KB</p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                onClick={handleRemoveReceipt}
                                                                className="text-red-600 hover:text-red-700 transition-colors"
                                                            >
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Billing Information */}
                            <div className="bg-white rounded-lg border border-gray-200 p-5">
                                <h2 className="text-sm font-semibold text-gray-900 mb-3">Billing Information</h2>
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">First Name</label>
                                            <input
                                                type="text"
                                                placeholder="John"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label>
                                            <input
                                                type="text"
                                                placeholder="Doe"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                                            <input
                                                type="email"
                                                placeholder="john@example.com"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                                            <input
                                                type="tel"
                                                placeholder="+1 (555) 123-4567"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">Address</label>
                                        <input
                                            type="text"
                                            placeholder="123 Main Street"
                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
                                            <input
                                                type="text"
                                                placeholder="New York"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                                            <input
                                                type="text"
                                                placeholder="United States"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">ZIP Code</label>
                                            <input
                                                type="text"
                                                placeholder="10001"
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Terms */}
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                <p className="text-xs text-blue-900">
                                    By completing this purchase you agree to our <a href="#" className="underline">Terms of Service</a> and <a href="#" className="underline">Privacy Policy</a>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right */}
                <div className="bg-gradient-to-br from-gray-900 via-gray-900 to-blue-950 h-screen sticky top-0 p-6 px-12 text-white w-full overflow-hidden">
                    <div className="text-white min-w-[350px] w-full max-w-lg">
                        <h2 className="text-lg font-bold mb-6 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">Payment Summary</h2>

                        <div className="space-y-4 mb-6">
                            <div className="pb-4 border-b border-white/10">
                                <div className="flex items-baseline justify-between mb-1">
                                    <span className="text-xs text-white/70">Order Total</span>
                                </div>
                                <div className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">$266.59</div>
                            </div>

                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-white/90">Subtotal</span>
                                    <span className="font-medium">$284.23</span>
                                </div>
                                <div className="flex justify-between text-green-300">
                                    <span>Discounts</span>
                                    <span className="font-medium">-$56.85</span>
                                </div>

                                {/* Coupon Code Section */}
                                <div className="pt-2 space-y-2">
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && handleAddCoupon()}
                                            placeholder="Enter coupon code"
                                            className="flex-1 px-3 py-2 text-xs bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:bg-white/15"
                                        />
                                        <button
                                            onClick={handleAddCoupon}
                                            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
                                        >
                                            Apply
                                        </button>
                                    </div>

                                    {/* Applied Coupons */}
                                    {appliedCoupons.length > 0 && (
                                        <div className="space-y-1.5">
                                            {appliedCoupons.map((code) => (
                                                <div key={code} className="flex items-center justify-between bg-green-500/10 border border-green-400/20 rounded-lg px-3 py-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                        </svg>
                                                        <span className="text-xs text-green-300 font-medium">{code}</span>
                                                    </div>
                                                    <button
                                                        onClick={() => handleRemoveCoupon(code)}
                                                        className="text-white/60 hover:text-white transition-colors"
                                                        aria-label="Remove coupon"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-white/90">Estimated Shipping</span>
                                    <span className="font-medium">$25.00</span>
                                </div>
                                <div className="text-xs text-white/80 pl-2">
                                    FedEx Ground
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/90">Taxes</span>
                                    <span className="font-medium">$14.21</span>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-white/10">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs font-semibold text-white/80">Order Total</span>
                                    <span className="text-xl font-bold bg-gradient-to-r from-blue-200 via-white to-blue-200 bg-clip-text text-transparent">$266.59</span>
                                </div>
                                <p className="text-xs text-white/80">Your purchase supports 3 impact areas 🌱</p>
                            </div>
                        </div>

                        <button
                            onClick={handleOrderReview}
                            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3 rounded-lg text-sm font-semibold hover:from-blue-500 hover:to-blue-400 transition-all flex items-center justify-center gap-2"
                        >
                            Pay Now
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </button>

                        <div className="mt-4 pt-4 border-t border-white/10">
                            <p className="text-xs text-white/80 text-center">
                                By completing this purchase you agree to our Terms of Service and Privacy Policy
                            </p>
                        </div>

                        {/* Security Badge */}
                        <div className="mt-6 bg-white/5 backdrop-blur rounded-lg p-4 border border-white/10 shadow-lg shadow-blue-500/10">
                            <div className="flex items-center gap-2">
                                <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <div>
                                    <p className="text-xs font-semibold text-white">Secure Payment</p>
                                    <p className="text-xs text-white/80">Your payment information is encrypted</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </ProtectedRoute>
    );
}

export default function CheckoutPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        }>
            <CheckoutPageContent />
        </Suspense>
    );
}