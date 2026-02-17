"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import { IoCardOutline, IoLogoPaypal, IoWalletOutline } from "react-icons/io5";
import { SiBitcoin } from "react-icons/si";
import { BsBank } from "react-icons/bs";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { getAuthToken, setUser as updateLocalUser, getUser } from "@/shared/utils/auth";
import creditCardType from 'credit-card-type';
import Cookies from 'js-cookie';

function CheckoutPageContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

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
    const trial = searchParams.get('trial') === 'true';

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'card' | 'bank' | 'paypal' | 'coinbase'>(workspaceId ? 'bank' : 'card');
    const [selectedCard, setSelectedCard] = useState<string>('');
    const [selectedPaymentToken, setSelectedPaymentToken] = useState<string>('');
    const [useAccountCredits, setUseAccountCredits] = useState<boolean>(false);
    const [couponCode, setCouponCode] = useState<string>('');
    const [appliedCoupons, setAppliedCoupons] = useState<string[]>([]);
    const [couponError, setCouponError] = useState<string>('');
    const [useNewPayment, setUseNewPayment] = useState<boolean>(!workspaceId);
    const [bankReceipt, setBankReceipt] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>(isAnnual ? 'annually' : 'monthly');
    const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
    const [availableCredits, setAvailableCredits] = useState<number>(0);
    const [loadingSubscription, setLoadingSubscription] = useState<boolean>(false);
    const [billingDetails, setBillingDetails] = useState<any>(null);
    const [selectedPlanDetails, setSelectedPlanDetails] = useState<any>(null);
    const [loadingBilling, setLoadingBilling] = useState<boolean>(false);
    const [installing, setInstalling] = useState<boolean>(false);
    const [installError, setInstallError] = useState<string>('');

    // Card form fields
    const [cardHolderName, setCardHolderName] = useState<string>('');
    const [cardNumber, setCardNumber] = useState<string>('');
    const [expiryDate, setExpiryDate] = useState<string>('');
    const [cvv, setCvv] = useState<string>('');
    const [setAsDefault, setSetAsDefault] = useState<boolean>(true);

    // Billing information form fields
    const [billingFirstName, setBillingFirstName] = useState<string>('');
    const [billingLastName, setBillingLastName] = useState<string>('');
    const [billingEmail, setBillingEmail] = useState<string>('');
    const [billingPhone, setBillingPhone] = useState<string>('');
    const [billingAddress, setBillingAddress] = useState<string>('');
    const [billingCity, setBillingCity] = useState<string>('');
    const [billingCountry, setBillingCountry] = useState<string>('');
    const [billingZipCode, setBillingZipCode] = useState<string>('');
    const [billingInfoModified, setBillingInfoModified] = useState<boolean>(false);
    const [loadingUserData, setLoadingUserData] = useState<boolean>(true);
    const [userData, setUserData] = useState<any>(null);

    // Load user data from cookie first, then API if needed
    useEffect(() => {
        const loadUserData = async () => {
            // Try to get user data from cookie first
            const cookieUser = getUser();

            // Check if we have sufficient billing data in cookie
            const hasBillingData = cookieUser && (
                cookieUser.firstName ||
                cookieUser.lastName ||
                cookieUser.contactNumber ||
                cookieUser.address ||
                cookieUser.city ||
                cookieUser.country ||
                cookieUser.zipCode
            );

            if (cookieUser) {
                setUserData(cookieUser);
                setBillingFirstName(cookieUser.firstName || '');
                setBillingLastName(cookieUser.lastName || '');
                setBillingEmail(cookieUser.email || '');
                setBillingPhone(cookieUser.contactNumber || '');
                setBillingAddress(cookieUser.address || '');
                setBillingCity(cookieUser.city || '');
                setBillingCountry(cookieUser.country || '');
                setBillingZipCode(cookieUser.zipCode || '');

                // If we have billing data in cookie, no need to fetch from API
                if (hasBillingData) {
                    setLoadingUserData(false);
                    return;
                }
            }

            // Fetch from API only if cookie doesn't have sufficient data
            try {
                const response = await apiClient.get(API_ENDPOINTS.USER_DATA);
                const user = response.data?.user;
                if (user) {
                    setUserData(user);
                    setBillingFirstName(user.firstName || '');
                    setBillingLastName(user.lastName || '');
                    setBillingEmail(user.email || '');
                    setBillingPhone(user.contactNumber || '');
                    setBillingAddress(user.address || '');
                    setBillingCity(user.city || '');
                    setBillingCountry(user.country || '');
                    setBillingZipCode(user.zipCode || '');
                    // Update cookie with fresh data
                    updateLocalUser(user);
                }
            } catch (error) {
                console.error('Failed to fetch user data:', error);
            } finally {
                setLoadingUserData(false);
            }
        };

        loadUserData();
    }, []);

    // Track billing info changes
    const handleBillingFieldChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string) => {
        setter(value);
        setBillingInfoModified(true);
    };

    // Detect card type based on card number using credit-card-type package
    const getCardType = (number: string): string => {
        const cleanNumber = number.replace(/\s/g, '');
        if (!cleanNumber) return 'unknown';

        const cardTypes = creditCardType(cleanNumber);
        if (cardTypes.length === 0) return 'unknown';

        // Map credit-card-type results to our icon types
        const typeMap: Record<string, string> = {
            'visa': 'visa',
            'mastercard': 'mastercard',
            'american-express': 'amex',
            'discover': 'discover',
            'jcb': 'jcb',
            'diners-club': 'diners',
            'maestro': 'maestro',
            'unionpay': 'unionpay',
            'mir': 'unknown',
            'elo': 'unknown',
            'hiper': 'unknown',
            'hipercard': 'unknown'
        };

        return typeMap[cardTypes[0].type] || 'unknown';
    };

    // Card type icon component - using images from public/images/icons/card
    const CardTypeIcon = ({ type }: { type: string }) => {
        const cardImageMap: Record<string, string> = {
            'visa': '/images/icons/card/visa.png',
            'mastercard': '/images/icons/card/mastercard.png',
            'amex': '/images/icons/card/american_express.png',
            'discover': '/images/icons/card/discover.jpg',
            'diners': '/images/icons/card/diners-club.png',
            'jcb': '/images/icons/card/JCB.png',
            'maestro': '/images/icons/card/maestro.png',
            'unionpay': '/images/icons/card/UnionPay.png'
        };

        const imageSrc = cardImageMap[type];

        if (imageSrc) {
            return (
                <Image
                    src={imageSrc}
                    alt={type}
                    width={32}
                    height={20}
                    className="object-contain"
                />
            );
        }

        // Default card icon for unknown types
        return (
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
        );
    };

    const handleAddCoupon = () => {
        if (couponCode.trim()) {
            setCouponError('Coupon not available');
            setTimeout(() => setCouponError(''), 3000);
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

    const handleInstallApp = async () => {
        if (!workspaceId || !appId || !billingId || !planId) {
            setInstallError('Missing required parameters');
            return;
        }

        setInstalling(true);
        setInstallError('');

        try {
            // Update billing information in user profile if modified
            if (billingInfoModified) {
                try {
                    const updateData: any = {};
                    if (billingFirstName !== userData?.firstName) updateData.firstName = billingFirstName;
                    if (billingLastName !== userData?.lastName) updateData.lastName = billingLastName;
                    if (billingPhone !== userData?.contactNumber) updateData.contactNumber = billingPhone;
                    if (billingAddress !== userData?.address) updateData.address = billingAddress;
                    if (billingCity !== userData?.city) updateData.city = billingCity;
                    if (billingCountry !== userData?.country) updateData.country = billingCountry;
                    if (billingZipCode !== userData?.zipCode) updateData.zipCode = billingZipCode;

                    if (Object.keys(updateData).length > 0) {
                        const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE, updateData, {
                            headers: {
                                'Authorization': `Bearer ${getAuthToken() || ''}`
                            }
                        });
                        updateLocalUser(response.data.user);
                    }
                } catch (profileError: any) {
                    console.error('Failed to update billing information:', profileError);
                    // Continue with installation even if profile update fails
                }
            }

            // Base payload
            const payload: any = {
                workspaceId,
                appId,
                billingId,
                planId,
                isAnnual: billingCycle === 'annually',
                isPayAsYouGo: isPayAsYouGoPlan
            };

            // Check if it's a free plan (no payment method needed)
            if (!isFreePlan && !isPayAsYouGoPlan) {
                // Paid plan - need payment method
                if (!useNewPayment && selectedPaymentToken) {
                    // Using existing payment method (token)
                    const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                    payload.paymentMethod = {
                        token: selectedPaymentToken,
                        default: selectedMethod?.isDefault || false,
                        secondary: !selectedMethod?.isDefault
                    };
                } else if (useNewPayment) {
                    // Using new card payment method (card is the only option)
                    if (!cardHolderName || !cardNumber || !expiryDate || !cvv) {
                        setInstallError('Please fill in all card details');
                        setInstalling(false);
                        return;
                    }

                    const [expMonth, expYear] = expiryDate.split('/');
                    const cleanCardNumber = cardNumber.replace(/\s/g, '');

                    // Detect card type
                    let cardType = 'unknown';
                    if (cleanCardNumber.startsWith('4')) cardType = 'visa';
                    else if (/^5[1-5]/.test(cleanCardNumber)) cardType = 'mastercard';
                    else if (/^3[47]/.test(cleanCardNumber)) cardType = 'amex';

                    payload.paymentMethod = {
                        cardHolderName,
                        cardNumbers: cleanCardNumber,
                        expireMonth: expMonth,
                        expireYear: `20${expYear}`,
                        cvv,
                        type: cardType,
                        default: setAsDefault,
                        secondary: !setAsDefault
                    };
                }
            } else if (useNewPayment && cardHolderName && cardNumber && expiryDate && cvv) {
                // Free plan or pay-as-you-go, but user added a new payment method - include it
                const [expMonth, expYear] = expiryDate.split('/');
                const cleanCardNumber = cardNumber.replace(/\s/g, '');

                // Detect card type
                let cardType = 'unknown';
                if (cleanCardNumber.startsWith('4')) cardType = 'visa';
                else if (/^5[1-5]/.test(cleanCardNumber)) cardType = 'mastercard';
                else if (/^3[47]/.test(cleanCardNumber)) cardType = 'amex';

                payload.paymentMethod = {
                    cardHolderName,
                    cardNumbers: cleanCardNumber,
                    expireMonth: expMonth,
                    expireYear: `20${expYear}`,
                    cvv,
                    type: cardType,
                    default: setAsDefault,
                    secondary: !setAsDefault
                };
            }

            const response = await apiClient.post(API_ENDPOINTS.INSTALL_APP, payload);

            if (response.data) {
                // Success - hard refresh to dashboard
                window.location.href = `/dashboard?installed=${appId}`;
            }
        } catch (error: any) {
            console.error('Install app error:', error);
            setInstallError(error.response?.data?.message || 'Failed to install app. Please try again.');
        } finally {
            setInstalling(false);
        }
    };

    const handleChangePlan = async () => {
        if (!workspaceId || !billingId || !planId || !currentPlanId) {
            setInstallError('Missing required parameters for plan change');
            return;
        }

        setInstalling(true);
        setInstallError('');

        try {
            // Update billing information in user profile if modified
            if (billingInfoModified) {
                try {
                    const updateData: any = {};
                    if (billingFirstName !== userData?.firstName) updateData.firstName = billingFirstName;
                    if (billingLastName !== userData?.lastName) updateData.lastName = billingLastName;
                    if (billingPhone !== userData?.contactNumber) updateData.contactNumber = billingPhone;
                    if (billingAddress !== userData?.address) updateData.address = billingAddress;
                    if (billingCity !== userData?.city) updateData.city = billingCity;
                    if (billingCountry !== userData?.country) updateData.country = billingCountry;
                    if (billingZipCode !== userData?.zipCode) updateData.zipCode = billingZipCode;

                    if (Object.keys(updateData).length > 0) {
                        const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE, updateData, {
                            headers: {
                                'Authorization': `Bearer ${getAuthToken() || ''}`
                            }
                        });
                        updateLocalUser(response.data.user);
                    }
                } catch (profileError: any) {
                    console.error('Failed to update billing information:', profileError);
                }
            }

            // Determine if it's workspace or app subscription
            const isWorkspaceSubscription = !appId;

            // Build payload based on subscription type
            const payload: any = {
                workspaceId,
                workspace: isWorkspaceSubscription,
                billingId,
                planId,
                isAnnual: billingCycle === 'annually',
                isPayAsYouGo: isPayAsYouGoPlan
            };

            // Add appId for app subscriptions
            if (!isWorkspaceSubscription && appId) {
                payload.appId = appId;
            }

            // Check if it's a free plan (no payment method needed)
            if (!isFreePlan && !isPayAsYouGoPlan) {
                // Paid plan - need payment method
                if (!useNewPayment && selectedPaymentToken) {
                    // Using existing payment method (token)
                    const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                    payload.paymentMethod = {
                        token: selectedPaymentToken,
                        default: selectedMethod?.isDefault || false,
                        secondary: !selectedMethod?.isDefault
                    };
                } else if (useNewPayment) {
                    // Using new card payment method
                    if (!cardHolderName || !cardNumber || !expiryDate || !cvv) {
                        setInstallError('Please fill in all card details');
                        setInstalling(false);
                        return;
                    }

                    const [expMonth, expYear] = expiryDate.split('/');
                    const cleanCardNumber = cardNumber.replace(/\s/g, '');

                    // Detect card type
                    let cardType = 'unknown';
                    if (cleanCardNumber.startsWith('4')) cardType = 'visa';
                    else if (/^5[1-5]/.test(cleanCardNumber)) cardType = 'mastercard';
                    else if (/^3[47]/.test(cleanCardNumber)) cardType = 'amex';

                    payload.paymentMethod = {
                        cardHolderName,
                        cardNumbers: cleanCardNumber,
                        expireMonth: expMonth,
                        expireYear: `20${expYear}`,
                        cvv,
                        type: cardType,
                        default: setAsDefault,
                        secondary: !setAsDefault
                    };
                }
            } else if (useNewPayment && cardHolderName && cardNumber && expiryDate && cvv) {
                // Free plan or pay-as-you-go, but user added a new payment method - include it
                const [expMonth, expYear] = expiryDate.split('/');
                const cleanCardNumber = cardNumber.replace(/\s/g, '');

                // Detect card type
                let cardType = 'unknown';
                if (cleanCardNumber.startsWith('4')) cardType = 'visa';
                else if (/^5[1-5]/.test(cleanCardNumber)) cardType = 'mastercard';
                else if (/^3[47]/.test(cleanCardNumber)) cardType = 'amex';

                payload.paymentMethod = {
                    cardHolderName,
                    cardNumbers: cleanCardNumber,
                    expireMonth: expMonth,
                    expireYear: `20${expYear}`,
                    cvv,
                    type: cardType,
                    default: setAsDefault,
                    secondary: !setAsDefault
                };
            }

            const response = await apiClient.post(API_ENDPOINTS.CHNAGE_PLAN, payload);

            if (response.data) {
                // Success - hard refresh to billing page
                window.location.href = '/dashboard/billing';
            }
        } catch (error: any) {
            console.error('Change plan error:', error);
            setInstallError(error.response?.data?.message || 'Failed to change plan. Please try again.');
        } finally {
            setInstalling(false);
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

    const handleBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) {
            router.back();
        } else {
            router.push('/dashboard');
        }
    };

    useEffect(() => {
        const fetchSubscription = async () => {
            if (!workspaceId) return;

            // Get subscriptionId from query param or from workspace cookie
            let subId = subscriptionId;
            if (!subId) {
                // Try to get subscriptionId from workspace cookie
                const workspaceCookie = Cookies.get('pepcut_selected_workspace');
                if (workspaceCookie) {
                    try {
                        const workspaceData = JSON.parse(workspaceCookie);
                        subId = workspaceData.subscriptionId;
                    } catch (e) {
                        console.error('Failed to parse workspace cookie:', e);
                    }
                }
            }

            if (!subId) return;

            setLoadingSubscription(true);
            try {
                const response = await apiClient.get(API_ENDPOINTS.SUBSCRIPTION(subId));
                const billing = response?.data?.billing;

                const credits = billing?.availableCredits || 0;
                setAvailableCredits(credits);

                const methods = billing?.paymentMethods || billing?.paymentMethod || [];
                const transformed = methods.map((pm: any, index: number) => {
                    const last4 = pm.last4 || (pm.cardNumbers ? String(pm.cardNumbers).slice(-4) : '');
                    const expiryMonth = pm.expiryMonth || pm.expireMonth || '';
                    const expiryYear = pm.expiryYear || pm.expireYear || '';
                    return {
                        id: String(index + 1),
                        token: pm.token || '',
                        type: pm.cardType || pm.type || 'Card',
                        last4,
                        expiry: expiryMonth && expiryYear ? `${expiryMonth}/${expiryYear}` : '',
                        isDefault: pm.default === true,
                        cardHolderName: pm.cardHolderName || ''
                    };
                });

                setPaymentMethods(transformed);

                // If no saved payment methods, select account credits by default
                if (transformed.length === 0) {
                    setUseAccountCredits(true);
                    setUseNewPayment(false);
                }
            } catch (error) {
                setPaymentMethods([]);
                setAvailableCredits(0);
                // Select account credits on error as well
                setUseAccountCredits(true);
                setUseNewPayment(false);
            } finally {
                setLoadingSubscription(false);
            }
        };

        fetchSubscription();
    }, [workspaceId, subscriptionId]);

    useEffect(() => {
        const fetchBilling = async () => {
            if (!billingId) return;
            setLoadingBilling(true);
            try {
                const response = await apiClient.get(API_ENDPOINTS.BILLING_BY_ID(billingId));
                const billing = response?.data?.billing;
                setBillingDetails(billing || null);

                if (billing?.plans && planId) {
                    const plan = billing.plans.find((p: any) => p.id === planId);
                    setSelectedPlanDetails(plan || null);
                } else {
                    setSelectedPlanDetails(null);
                }
            } catch (error) {
                setBillingDetails(null);
                setSelectedPlanDetails(null);
            } finally {
                setLoadingBilling(false);
            }
        };

        fetchBilling();
    }, [billingId, planId]);

    const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
    const monthlyPrice = Number(selectedPlanDetails?.monthlyPrice || 0);
    const annualPrice = Number(selectedPlanDetails?.annualPrice || 0);
    const basePrice = Number(selectedPlanDetails?.basePrice || 0);
    const isPayAsYouGoPlan = selectedPlanDetails?.payAsYouGo === true;
    const isFreePlan = !isPayAsYouGoPlan && monthlyPrice === 0 && annualPrice === 0;
    const monthlyDisplay = billingCycle === 'annually' && annualPrice > 0
        ? annualPrice / 12
        : monthlyPrice;
    // For pay-as-you-go plans, use basePrice; otherwise use the normal calculation
    const summaryAmount = isPayAsYouGoPlan
        ? basePrice
        : (billingCycle === 'annually' && annualPrice > 0 ? annualPrice : monthlyDisplay);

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
                                <button
                                    onClick={handleBack}
                                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                    <span className="text-sm font-medium">Back</span>
                                </button>
                                <h1 className="text-2xl font-bold text-gray-900 mb-2">Checkout</h1>
                                <p className="text-sm text-gray-600">Complete your purchase securely</p>
                            </div>

                            {trial && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
                                    <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 8v0m9 4a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-blue-900">Try everything free for 30 days</p>
                                        <p className="text-xs text-blue-800">
                                            You’ll need to add a payment method to install apps, but you won’t be charged for 30 days. Test all features, and if you’re not happy, cancel anytime before day 30 you won’t pay anything.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Billing Cycle - only show when plan has annual pricing option and isAnnual query is not set */}
                            {!isFreePlan && !isPayAsYouGoPlan && annualPrice > 0 && !isAnnual && (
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
                                                    <p className="text-xs text-gray-500">
                                                        {`${formatCurrency(monthlyPrice)} / month`}
                                                    </p>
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
                                                        {annualPrice > 0 && monthlyPrice > 0 && (
                                                            <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-semibold rounded">Save 20%</span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-gray-500">
                                                        {`${formatCurrency(annualPrice > 0 ? annualPrice / 12 : monthlyPrice)} / month`}
                                                    </p>
                                                </div>
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            )}

                            {/* Payment Method Selection - hide for free plans unless no payment methods exist */}
                            {(!isFreePlan || (isFreePlan && paymentMethods.length === 0)) && (
                                <div className="bg-white rounded-lg border border-gray-200 p-5">
                                    <h2 className="text-sm font-semibold text-gray-900 mb-4">Choose how to pay</h2>

                                    {/* Account Credits */}
                                    {workspaceId && (
                                        <div className="mb-4">
                                            <label className={`flex items-center justify-between p-4 border-1 rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-md transition-all ${useAccountCredits ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="radio"
                                                        name="paymentMethodSelection"
                                                        checked={useAccountCredits}
                                                        onChange={() => {
                                                            setUseAccountCredits(true);
                                                            setSelectedPaymentToken('');
                                                            setUseNewPayment(false);
                                                        }}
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
                                                        <p className="text-xs text-gray-500">${availableCredits.toFixed(2)} available</p>
                                                    </div>
                                                </div>
                                            </label>
                                        </div>
                                    )}

                                    {/* Saved Payment Cards - 2 Column Grid */}
                                    {workspaceId && (
                                        <div className="grid grid-cols-2 gap-3 mb-4">
                                            {paymentMethods.length === 0 && !loadingSubscription ? (
                                                <div className="col-span-2 text-xs text-gray-500">
                                                    No saved payment methods yet.
                                                </div>
                                            ) : (
                                                paymentMethods.map((method) => (
                                                    <label
                                                        key={method.id}
                                                        className={`flex items-center justify-between p-4 border-1 rounded-lg cursor-pointer hover:border-blue-500 hover:shadow-md transition-all ${selectedPaymentToken === method.token ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <input
                                                                type="radio"
                                                                name="savedPaymentMethod"
                                                                checked={selectedPaymentToken === method.token}
                                                                onChange={() => {
                                                                    setSelectedPaymentToken(method.token);
                                                                    setUseNewPayment(false);
                                                                    setUseAccountCredits(false);
                                                                }}
                                                                className="w-4 h-4 text-blue-600"
                                                            />
                                                            <div className="w-10 h-7 bg-white rounded flex items-center justify-center border border-gray-300 overflow-hidden">
                                                                <span className="text-[10px] text-gray-700 font-semibold">
                                                                    {method.type}
                                                                </span>
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium text-gray-900">
                                                                    {method.type} •••• {method.last4 || '••••'}
                                                                </p>
                                                                <p className="text-xs text-gray-500">
                                                                    {method.expiry ? `Expires ${method.expiry}` : 'Expiry unavailable'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {method.isDefault && (
                                                            <span className="px-2 py-0.5 bg-gray-900 text-white text-xs font-medium rounded">Default</span>
                                                        )}
                                                    </label>
                                                ))
                                            )}
                                        </div>
                                    )}

                                    {/* Add New Payment Method Button */}
                                    {workspaceId && (
                                        <button
                                            onClick={() => {
                                                setUseNewPayment(!useNewPayment);
                                                if (!useNewPayment) {
                                                    setUseAccountCredits(false);
                                                    setSelectedPaymentToken('');
                                                }
                                            }}
                                            className="w-full p-4 border-1 border-dashed border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-blue-500 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                            Add new payment method
                                        </button>
                                    )}

                                    {/* Payment Method Options */}
                                    {/* Card Details Form - shown when adding new payment */}
                                    {useNewPayment && (
                                        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                                            <p className="text-xs font-semibold text-gray-700 mb-3">Card Details</p>

                                            <div className="space-y-3">
                                                {/* Cardholder Name */}
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                                        Cardholder Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="John Doe"
                                                        value={cardHolderName}
                                                        onChange={(e) => setCardHolderName(e.target.value)}
                                                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                                    />
                                                </div>

                                                {/* Card Number */}
                                                <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                                        Card Number
                                                    </label>
                                                    <div className="relative">
                                                        <div className="absolute left-3 top-1/2 -translate-y-1/2">
                                                            <CardTypeIcon type={getCardType(cardNumber)} />
                                                        </div>
                                                        <input
                                                            type="text"
                                                            placeholder="1234 5678 9012 3456"
                                                            maxLength={19}
                                                            value={cardNumber}
                                                            onChange={(e) => {
                                                                const value = e.target.value.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
                                                                setCardNumber(value);
                                                            }}
                                                            className={`w-full ${cardNumber ? 'pl-14' : 'pl-10'} pr-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white`}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Expiry Date and CVV */}
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                                            Expiry Date
                                                        </label>
                                                        <input
                                                            type="text"
                                                            placeholder="MM/YY"
                                                            maxLength={5}
                                                            value={expiryDate}
                                                            onChange={(e) => {
                                                                let value = e.target.value.replace(/\D/g, '');
                                                                if (value.length >= 2) {
                                                                    value = value.slice(0, 2) + '/' + value.slice(2);
                                                                }
                                                                setExpiryDate(value);
                                                            }}
                                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                                            CVV
                                                        </label>
                                                        <input
                                                            type="text"
                                                            placeholder="123"
                                                            maxLength={4}
                                                            value={cvv}
                                                            onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                                                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Security Note */}
                                                <div className="flex items-start gap-2 mt-3 p-2 bg-blue-100 rounded-md">
                                                    <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                    </svg>
                                                    <p className="text-xs text-blue-900">
                                                        Your card information is encrypted and secure
                                                    </p>
                                                </div>

                                                {/* Set as Default Checkbox */}
                                                <label className="flex items-center gap-2 mt-3 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={setAsDefault}
                                                        onChange={(e) => setSetAsDefault(e.target.checked)}
                                                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                                    />
                                                    <span className="text-xs text-gray-700">Set as default payment method</span>
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Billing Information */}
                            <div className="bg-white rounded-lg border border-gray-200 p-5">
                                <h2 className="text-sm font-semibold text-gray-900 mb-3">Billing Information</h2>
                                {loadingUserData ? (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                        </div>
                                        <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                            <div className="h-[62px] bg-gray-100 rounded-md animate-pulse" />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">First Name</label>
                                                <input
                                                    type="text"
                                                    placeholder="John"
                                                    value={billingFirstName}
                                                    onChange={(e) => handleBillingFieldChange(setBillingFirstName, e.target.value)}
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Last Name</label>
                                                <input
                                                    type="text"
                                                    placeholder="Doe"
                                                    value={billingLastName}
                                                    onChange={(e) => handleBillingFieldChange(setBillingLastName, e.target.value)}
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
                                                    value={billingEmail}
                                                    disabled
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-gray-50 text-gray-500 cursor-not-allowed"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
                                                <input
                                                    type="tel"
                                                    placeholder="+1 (555) 123-4567"
                                                    value={billingPhone}
                                                    onChange={(e) => handleBillingFieldChange(setBillingPhone, e.target.value)}
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Address</label>
                                            <input
                                                type="text"
                                                placeholder="123 Main Street"
                                                value={billingAddress}
                                                onChange={(e) => handleBillingFieldChange(setBillingAddress, e.target.value)}
                                                className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">City</label>
                                                <input
                                                    type="text"
                                                    placeholder="New York"
                                                    value={billingCity}
                                                    onChange={(e) => handleBillingFieldChange(setBillingCity, e.target.value)}
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                                                <input
                                                    type="text"
                                                    placeholder="United States"
                                                    value={billingCountry}
                                                    onChange={(e) => handleBillingFieldChange(setBillingCountry, e.target.value)}
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">ZIP Code</label>
                                                <input
                                                    type="text"
                                                    placeholder="10001"
                                                    value={billingZipCode}
                                                    onChange={(e) => handleBillingFieldChange(setBillingZipCode, e.target.value)}
                                                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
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
                                <div className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {isFreePlan ? 'FREE' : formatCurrency(summaryAmount)}
                                </div>
                                {isPayAsYouGoPlan && (
                                    <p className="text-xs text-white/60 mt-1">Base price + usage</p>
                                )}
                            </div>

                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-white/90">Subtotal</span>
                                    <span className="font-medium">
                                        {isFreePlan ? formatCurrency(0) : formatCurrency(summaryAmount)}
                                    </span>
                                </div>
                                {billingCycle === 'annually' && annualPrice > 0 && monthlyPrice > 0 && !isPayAsYouGoPlan && (
                                    <div className="flex justify-between text-green-300">
                                        <span>Discounts</span>
                                        <span className="font-medium">-{formatCurrency((monthlyPrice * 12) - annualPrice)}</span>
                                    </div>
                                )}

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

                                    {/* Coupon Error */}
                                    {couponError && (
                                        <div className="flex items-center gap-2 bg-red-500/10 border border-red-400/20 rounded-lg px-3 py-1.5">
                                            <svg className="w-3.5 h-3.5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                            </svg>
                                            <span className="text-xs text-red-300 font-medium">{couponError}</span>
                                        </div>
                                    )}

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

                            {/* <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-white/90">Processing Fee ( 3% )</span>
                                    <span className="font-medium">$0.89</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/90">Government Tax</span>
                                    <span className="font-medium">$4.54</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/90">Vat</span>
                                    <span className="font-medium">$16.32</span>
                                </div>
                            </div> */}

                            <div className="pt-4 border-t border-white/10">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs font-semibold text-white/80">Order Total</span>
                                    <span className="text-xl font-bold bg-gradient-to-r from-blue-200 via-white to-blue-200 bg-clip-text text-transparent">
                                        {isFreePlan ? 'FREE' : formatCurrency(summaryAmount)}
                                    </span>
                                </div>
                                <p className="text-xs text-white/80">
                                    {isPayAsYouGoPlan
                                        ? 'Base price + usage'
                                        : (billingCycle === 'annually' && annualPrice > 0 && `Billed annually at ${formatCurrency(annualPrice)}`)}
                                </p>
                            </div>
                        </div>

                        {/* Install Error */}
                        {installError && (
                            <div className="mb-4 flex items-center gap-2 bg-red-500/10 border border-red-400/20 rounded-lg px-3 py-2">
                                <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                                <span className="text-xs text-red-300 font-medium">{installError}</span>
                            </div>
                        )}

                        <button
                            onClick={currentPlanId ? handleChangePlan : appId ? handleInstallApp : handleOrderReview}
                            disabled={installing}
                            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3 rounded-lg text-sm font-semibold hover:from-blue-500 hover:to-blue-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {installing ? (
                                <>
                                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    {currentPlanId ? 'Changing Plan...' : 'Installing...'}
                                </>
                            ) : (
                                currentPlanId ? 'Change Plan' : appId ? 'Install App' : 'Pay Now'
                            )}
                        </button>

                        <div className="mt-4 pt-4 border-t border-white/10">
                            <p className="text-xs text-white/80 text-center">
                                By completing this purchase you agree to our <a href="https://pepcut.com/terms-and-conditions" target="_blank" className="underline">Terms of Service</a> and <a href="https://pepcut.com/privacy-policy" target="_blank" className="underline">Privacy Policy</a>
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