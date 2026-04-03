"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import { apiClient, API_ENDPOINTS, PAYPAL_CONFIG } from "@/shared/config/api";
import { getAuthToken, setUser as updateLocalUser, getUser } from "@/shared/utils/auth";
import Cookies from 'js-cookie';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import type { OnApproveData, OnApproveActions } from "@paypal/paypal-js";
import { HiOutlineCheckCircle } from 'react-icons/hi2';

import { useWorkspaces } from "@/shared/hooks/useWorkspaces";

function CheckoutPageContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const [workspaceId, setWorkspaceId] = useState<string | null>(searchParams.get('workspaceId'));
    const subscriptionId = searchParams.get('subscriptionId');
    const isAnnual = searchParams.get('isAnnual') === 'true';
    const billingId = searchParams.get('billingId');
    const planId = searchParams.get('planId');
    const [localAppId, setLocalAppId] = useState<string | null>(searchParams.get('appId'));
    const projectId = searchParams.get('projectId');
    const [localProjectId, setLocalProjectId] = useState<string | null>(projectId);
    const [showProjectModal, setShowProjectModal] = useState<boolean>(false);
    const [showAppConflictModal, setShowAppConflictModal] = useState<boolean>(false);
    const currentPlanId = searchParams.get('currentPlanId');
    const trial = searchParams.get('trial') === 'true';
    const navigateTo = searchParams.get('navigateTo');
    const isWorkRequest = searchParams.get('isWorkRequest') === 'true';
    const oneTime = searchParams.get('oneTime') === 'true'; // One-time payment flag from URL (default: false for subscriptions)

    const resolveNavigateTo = (defaultTarget: string) => navigateTo || defaultTarget;

    const [selectedPaymentToken, setSelectedPaymentToken] = useState<string>('');
    const [useAccountCredits, setUseAccountCredits] = useState<boolean>(false);
    const [couponCode, setCouponCode] = useState<string>('');
    const [appliedCoupons, setAppliedCoupons] = useState<string[]>([]);
    const [couponError, setCouponError] = useState<string>('');
    const [useNewPayment, setUseNewPayment] = useState<boolean>(!workspaceId);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annually'>(isAnnual ? 'annually' : 'monthly');
    const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
    const [availableCredits, setAvailableCredits] = useState<number>(0);
    const [loadingSubscription, setLoadingSubscription] = useState<boolean>(false);
    const [selectedPlanDetails, setSelectedPlanDetails] = useState<any>(null);
    const [installing, setInstalling] = useState<boolean>(false);
    const [installError, setInstallError] = useState<string>('');
    const [isCardFormVisible, setIsCardFormVisible] = useState<boolean>(false);
    const [showRefundModal, setShowRefundModal] = useState(false);
    const [refundDetails, setRefundDetails] = useState<{ transactionId: string; amount: string; date: Date } | null>(null);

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
    const [paymentLoading, setPaymentLoading] = useState<boolean>(false);

    // Workspace Selection Modal State
    const [showWorkspaceModal, setShowWorkspaceModal] = useState<boolean>(false);
    const { data: workspacesData, isLoading: workspacesLoading } = useWorkspaces();

    // Handle missing workspaceId
    useEffect(() => {
        if (!workspaceId && workspacesData?.workspaces) {
            const userWorkspaces = workspacesData.workspaces;

            if (userWorkspaces.length === 1) {
                // Auto-select if only 1 workspace
                const singleWorkspaceId = userWorkspaces[0].workspaceId;
                setWorkspaceId(singleWorkspaceId);
                setUseNewPayment(false); // Trigger re-evaluation of payment methods

                // Update URL params without reloading page
                const params = new URLSearchParams(searchParams.toString());
                params.set('workspaceId', singleWorkspaceId);
                router.replace(`?${params.toString()}`, { scroll: false });
            } else if (userWorkspaces.length > 1) {
                // Show modal to select workspace
                setShowWorkspaceModal(true);
            } else {
                // No workspaces - ideally redirect to create workspace
                router.push('/dashboard/create-a-workspace');
            }
        }
    }, [workspaceId, workspacesData, searchParams, router]);

    const handleSelectWorkspace = (selectedId: string) => {
        setWorkspaceId(selectedId);
        setShowWorkspaceModal(false);
        setUseNewPayment(false);

        // Update URL params
        const params = new URLSearchParams(searchParams.toString());
        params.set('workspaceId', selectedId);
        router.replace(`?${params.toString()}`, { scroll: false });
    };

    // Handle missing projectId
    useEffect(() => {
        if (workspaceId && workspacesData?.workspaces && !localAppId && !localProjectId) {
            const currentWorkspace = workspacesData.workspaces.find((w: any) => w.workspaceId === workspaceId);
            if (currentWorkspace?.websites && currentWorkspace.websites.length > 0) {
                if (currentWorkspace.websites.length === 1) {
                    const singleProjectId = currentWorkspace.websites[0].id;
                    setLocalProjectId(singleProjectId);
                    const params = new URLSearchParams(searchParams.toString());
                    params.set('projectId', singleProjectId);
                    router.replace(`?${params.toString()}`, { scroll: false });
                } else {
                    setShowProjectModal(true);
                }
            }
        }
    }, [workspaceId, workspacesData, localAppId, localProjectId, searchParams, router]);

    const handleSelectProject = (selectedId: string) => {
        setLocalProjectId(selectedId);
        setShowProjectModal(false);

        // Update URL params
        const params = new URLSearchParams(searchParams.toString());
        params.set('projectId', selectedId);
        router.replace(`?${params.toString()}`, { scroll: false });
    };

    // Handle App vs Project conflict
    useEffect(() => {
        if (localAppId && localProjectId && !showAppConflictModal) {
            setShowAppConflictModal(true);
        }
    }, [localAppId, localProjectId, showAppConflictModal]);

    const handleAppConflictResolution = (isInstallingApp: boolean) => {
        const params = new URLSearchParams(searchParams.toString());

        if (isInstallingApp) {
            setLocalProjectId(null);
            params.delete('projectId');
        } else {
            setLocalAppId(null);
            params.delete('appId');
        }

        setShowAppConflictModal(false);
        router.replace(`?${params.toString()}`, { scroll: false });
    };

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

    const handleAddCoupon = () => {
        if (couponCode.trim()) {
            setCouponError('Coupon not available');
            setTimeout(() => setCouponError(''), 3000);
        }
    };

    const handleRemoveCoupon = (code: string) => {
        setAppliedCoupons(appliedCoupons.filter(c => c !== code));
    };

    const handleRefund = async (transactionId: string, amount: string) => {
        try {
            const refundPayload = {
                transactionId,
                amount: parseFloat(amount),
                gateway: 'paypal'
            };
            await apiClient.post(API_ENDPOINTS.REFUND_PAYMENT, refundPayload);
            setRefundDetails({ transactionId, amount, date: new Date() });
            setShowRefundModal(true);
            setInstallError('');
        } catch (refundError: any) {
            console.error('CRITICAL: Refund failed:', refundError);
            setInstallError(`Critical error: Payment processed but order failed and refund could not be automated. Transaction ID: ${transactionId}`);
        }
    };

    const handleInstallApp = async (paypalTransactionId?: string, amount?: string) => {
        if (!workspaceId || (!localAppId && !localProjectId) || !billingId || !planId) {
            setInstallError('Missing required parameters');
            return;
        }

        // If this is a work request, delegate to handleWorkRequestCheckout instead
        if (isWorkRequest) {
            return handleWorkRequestCheckout(paypalTransactionId, amount);
        }

        setInstalling(true);
        setPaymentLoading(true);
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
                billingId,
                planId,
                isAnnual: billingCycle === 'annually',
                isPayAsYouGo: isPayAsYouGoPlan
            };

            if (localAppId) {
                payload.appId = localAppId;
            }
            if (localProjectId) {
                payload.projectId = localProjectId;
            }

            if (useAccountCredits && !paypalTransactionId) {
                payload.payByAccountCredits = true;
                payload.amount = summaryAmount;
            } else if (paypalTransactionId) {
                payload.amount = amount ? parseFloat(amount) : undefined;
                payload.paymentMethod = {
                    gateway: 'paypal',
                    transactionId: paypalTransactionId,
                };
            } else if (!isFreePlan && !isPayAsYouGoPlan) {
                // Paid plan - need payment method
                if (!useNewPayment && selectedPaymentToken) {
                    // Using existing payment method (token)
                    const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                    payload.paymentMethod = {
                        token: selectedPaymentToken,
                        default: selectedMethod?.isDefault || false,
                        secondary: !selectedMethod?.isDefault
                    };
                }
            }

            // Use correct API based on billing type
            let apiEndpoint: string;
            if (oneTime) {
                // One-time payment - use ONE_TIME_PAYMENT API
                apiEndpoint = API_ENDPOINTS.ONE_TIME_PAYMENT;
                payload.amount = summaryAmount; // Ensure amount is set for one-time payments
            } else {
                // Subscription - use INSTALL_APP API
                apiEndpoint = API_ENDPOINTS.INSTALL_APP;
            }

            const response = await apiClient.post(apiEndpoint, payload);

            if (response.data) {
                // Success - navigate to configured URL if present
                window.location.href = resolveNavigateTo('/dashboard');
            }
        } catch (error: any) {
            console.error('Install app error:', error);
            if (paypalTransactionId && amount) {
                await handleRefund(paypalTransactionId, amount);
            } else {
                setInstallError(error.response?.data?.message || 'Failed to install app. Please try again.');
            }
        } finally {
            setInstalling(false);
            setPaymentLoading(false);
            setIsCardFormVisible(false);
        }
    };

    const handleChangePlan = async (paypalTransactionId?: string, amount?: string) => {
        if (!workspaceId || !billingId || !planId || !currentPlanId) {
            setInstallError('Missing required parameters for plan change');
            return;
        }

        // If this is a work request, delegate to handleWorkRequestCheckout instead
        if (isWorkRequest) {
            return handleWorkRequestCheckout(paypalTransactionId, amount);
        }

        setPaymentLoading(true);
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

            // Determine if it's workspace or app/project subscription
            const isWorkspaceSubscription = !localAppId && !localProjectId;

            // Build payload based on subscription type
            const payload: any = {
                workspaceId,
                workspace: isWorkspaceSubscription,
                billingId,
                planId,
                isAnnual: billingCycle === 'annually',
                isPayAsYouGo: isPayAsYouGoPlan
            };

            if (localAppId) {
                payload.appId = localAppId;
            }
            if (localProjectId) {
                payload.projectId = localProjectId;
            }

            if (useAccountCredits && !paypalTransactionId) {
                payload.payByAccountCredits = true;
                payload.amount = summaryAmount;
            } else if (paypalTransactionId) {
                payload.amount = amount ? parseFloat(amount) : undefined;
                payload.paymentMethod = {
                    gateway: 'paypal',
                    transactionId: paypalTransactionId,
                };
            } else if (!isFreePlan && !isPayAsYouGoPlan) {
                // Paid plan - need payment method
                if (!useNewPayment && selectedPaymentToken) {
                    // Using existing payment method (token)
                    const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                    payload.paymentMethod = {
                        token: selectedPaymentToken,
                        default: selectedMethod?.isDefault || false,
                        secondary: !selectedMethod?.isDefault
                    };
                }
            }

            // Use correct API based on billing type
            let apiEndpoint: string;
            if (oneTime) {
                // One-time payment - use ONE_TIME_PAYMENT API
                apiEndpoint = API_ENDPOINTS.ONE_TIME_PAYMENT;
                payload.amount = summaryAmount; // Ensure amount is set for one-time payments
            } else {
                // Subscription - use CHNAGE_PLAN API
                apiEndpoint = API_ENDPOINTS.CHNAGE_PLAN;
            }

            const response = await apiClient.post(apiEndpoint, payload);

            if (response.data) {
                // Success - navigate to configured URL if present
                window.location.href = resolveNavigateTo('/dashboard/billing');
            }
        } catch (error: any) {
            console.error('Change plan error:', error);
            if (paypalTransactionId && amount) {
                await handleRefund(paypalTransactionId, amount);
            } else {
                setInstallError(error.response?.data?.message || 'Failed to change plan. Please try again.');
            }
        } finally {
            setPaymentLoading(false);
            setInstalling(false);
            setIsCardFormVisible(false);

        }
    };

    const handleWorkRequestCheckout = async (paypalTransactionId?: string, amount?: string) => {
        setInstalling(true);
        setPaymentLoading(true);
        setInstallError('');

        let paymentId: string | null = null;
        let refundTransactionId: string | null = null;
        let refundAmount: string | null = null;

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
                        await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE, updateData, {
                            headers: { 'Authorization': `Bearer ${getAuthToken() || ''}` }
                        });
                        const updatedUser = { ...getUser(), ...updateData };
                        updateLocalUser(updatedUser);
                    }
                } catch (profileError: any) {
                    console.error('Failed to update billing information:', profileError);
                }
            }

            // Scenario 1: One-time payment (service like website design)
            if (oneTime) {
                const oneTimePaymentPayload: any = {
                    workspaceId,
                    billingId,
                    planId,
                    amount: summaryAmount,
                };

                // Handle payment for one-time service
                if (useAccountCredits && !paypalTransactionId) {
                    oneTimePaymentPayload.payByAccountCredits = true;
                } else if (paypalTransactionId) {
                    refundTransactionId = paypalTransactionId;
                    refundAmount = amount || String(summaryAmount);
                    oneTimePaymentPayload.amount = amount ? parseFloat(amount) : undefined;
                    oneTimePaymentPayload.paymentMethod = {
                        gateway: 'paypal',
                        transactionId: paypalTransactionId,
                    };
                } else if (selectedPaymentToken) {
                    const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                    oneTimePaymentPayload.paymentMethod = {
                        token: selectedPaymentToken,
                        default: selectedMethod?.isDefault || false,
                        secondary: !selectedMethod?.isDefault
                    };
                } else if (!isFreePlan) {
                    throw new Error("No payment method selected.");
                }

                // Call ONE_TIME_PAYMENT API for service purchases
                const oneTimePaymentRes = await apiClient.post(API_ENDPOINTS.ONE_TIME_PAYMENT, oneTimePaymentPayload);
                
                if (!oneTimePaymentRes.data) {
                    throw new Error('Failed to process one-time payment');
                }

                paymentId = oneTimePaymentRes.data?.paymentHistoryId;

                // After payment is successful, create work request
                const workRequestDataString = localStorage.getItem('workRequest');
                if (workRequestDataString) {
                    const workRequestData = JSON.parse(workRequestDataString);
                    if (paymentId) {
                        workRequestData.paymentInfo = [{
                            id: paymentId,
                            amount: summaryAmount,
                        }];
                    }
                    await apiClient.post(API_ENDPOINTS.WORK_REQ, workRequestData);
                    localStorage.removeItem('workRequest');
                }

                // Navigate after successful payment + work request
                window.location.href = resolveNavigateTo(navigateTo || '/dashboard');
            } else {
                // Scenario 2: Work request with subscription (projectId or appId + billingId + planId)
                // This means install subscription first, then create work request
                const hasSubscriptionParams = (localProjectId || localAppId) && billingId && planId;
                
                if (hasSubscriptionParams) {
                    // Determine if it's workspace or app/project subscription
                    const isWorkspaceSubscription = !localAppId && !localProjectId;

                    // Step 1: Build subscription payload
                    const subscriptionPayload: any = {
                        workspaceId,
                        workspace: isWorkspaceSubscription,
                        billingId,
                        planId,
                        isAnnual: billingCycle === 'annually',
                        isPayAsYouGo: isPayAsYouGoPlan
                    };

                    if (localAppId) {
                        subscriptionPayload.appId = localAppId;
                    }
                    if (localProjectId) {
                        subscriptionPayload.projectId = localProjectId;
                    }

                    // Handle payment for subscription
                    if (useAccountCredits && !paypalTransactionId) {
                        subscriptionPayload.payByAccountCredits = true;
                        subscriptionPayload.amount = summaryAmount;
                    } else if (paypalTransactionId) {
                        refundTransactionId = paypalTransactionId;
                        refundAmount = amount || String(summaryAmount);
                        subscriptionPayload.amount = amount ? parseFloat(amount) : undefined;
                        subscriptionPayload.paymentMethod = {
                            gateway: 'paypal',
                            transactionId: paypalTransactionId,
                        };
                    } else if (!isFreePlan && !isPayAsYouGoPlan) {
                        if (!useNewPayment && selectedPaymentToken) {
                            const selectedMethod = paymentMethods.find(pm => pm.token === selectedPaymentToken);
                            subscriptionPayload.paymentMethod = {
                                token: selectedPaymentToken,
                                default: selectedMethod?.isDefault || false,
                                secondary: !selectedMethod?.isDefault
                            };
                        }
                    }

                    // Determine which API to call: CHNAGE_PLAN if updating existing plan, INSTALL_APP if new subscription
                    let subscriptionApiEndpoint: string;
                    if (currentPlanId) {
                        // User has existing plan - use CHNAGE_PLAN API
                        subscriptionApiEndpoint = API_ENDPOINTS.CHNAGE_PLAN;
                        subscriptionPayload.currentPlanId = currentPlanId;
                    } else {
                        // New subscription - use INSTALL_APP API
                        subscriptionApiEndpoint = API_ENDPOINTS.INSTALL_APP;
                    }

                    // Call subscription API to add/update subscription to DB
                    const subscriptionRes = await apiClient.post(subscriptionApiEndpoint, subscriptionPayload);
                    
                    if (!subscriptionRes.data) {
                        throw new Error('Failed to process subscription');
                    }

                    paymentId = subscriptionRes.data?.paymentHistoryId;

                    // Step 2: After subscription is successful, create work request
                    const workRequestDataString = localStorage.getItem('workRequest');
                    if (workRequestDataString) {
                        const workRequestData = JSON.parse(workRequestDataString);
                        if (paymentId) {
                            workRequestData.paymentInfo = [{
                                id: paymentId,
                                amount: summaryAmount,
                            }];
                        }
                        await apiClient.post(API_ENDPOINTS.WORK_REQ, workRequestData);
                        localStorage.removeItem('workRequest');
                    }

                    // Step 3: Navigate after successful subscription + work request
                    window.location.href = resolveNavigateTo(navigateTo || '/dashboard');
                } else {
                    throw new Error('Missing required parameters for work request subscription');
                }
            }

        } catch (error: any) {
            console.error('Work request checkout error:', error);
            // If payment was successful but work request failed, refund the payment
            if (refundTransactionId && refundAmount) {
                await handleRefund(refundTransactionId, refundAmount);
            } else {
                setInstallError(error.response?.data?.message || 'Failed to process work request. Please try again.');
            }
        } finally {
            setInstalling(false);
            setPaymentLoading(false);
            setIsCardFormVisible(false);
        }
    };

    const handleBack = () => {
        if (navigateTo) {
            window.location.href = navigateTo;
        } else {
            router.back();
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
            try {
                const response = await apiClient.get(API_ENDPOINTS.BILLING_BY_ID(billingId));
                const billing = response?.data?.billing;

                if (billing?.plans && planId) {
                    const plan = billing.plans.find((p: any) => p.id === planId);
                    setSelectedPlanDetails(plan || null);
                } else {
                    setSelectedPlanDetails(null);
                }
            } catch (error) {
                console.error('Failed to fetch billing details:', error);
                setSelectedPlanDetails(null);
            }
        };

        fetchBilling();
    }, [billingId, planId]);

    const formatCurrency = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const monthlyPrice = Number(selectedPlanDetails?.monthlyPrice || 0);
    const annualPrice = Number(selectedPlanDetails?.annualPrice || 0);
    const basePrice = Number(selectedPlanDetails?.basePrice || 0);
    const isPayAsYouGoPlan = selectedPlanDetails?.payAsYouGo === true;
    const isFreePlan = !isPayAsYouGoPlan && monthlyPrice === 0 && annualPrice === 0;

    // Calculate exact savings percentage
    const savingsPercentage = monthlyPrice > 0 && annualPrice > 0
        ? Math.round((1 - (annualPrice / (monthlyPrice * 12))) * 100)
        : 20;

    const monthlyDisplay = billingCycle === 'annually' && annualPrice > 0
        ? annualPrice / 12
        : monthlyPrice;
    // For pay-as-you-go plans, use basePrice; otherwise use the normal calculation
    const summaryAmount = isPayAsYouGoPlan
        ? basePrice
        : (billingCycle === 'annually' && annualPrice > 0 ? annualPrice : monthlyDisplay);

    const subtotalForDisplay = billingCycle === 'annually' && annualPrice > 0 && !isPayAsYouGoPlan
        ? monthlyPrice * 12
        : summaryAmount;

    // Check if at least one query parameter is provided
    const hasRequiredParams = planId || subscriptionId || localAppId || localProjectId || billingId || isAnnual;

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
                                onClick={() => window.location.href = resolveNavigateTo('/dashboard')}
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
                            {!isFreePlan && !isPayAsYouGoPlan && annualPrice > 0 && !isAnnual && !isCardFormVisible && (
                                <div className="bg-white rounded-lg border border-gray-200 p-5">
                                    <h2 className="text-sm font-semibold text-gray-900 mb-2">Billing cycle</h2>
                                    <p className="text-xs text-gray-500 mb-4">Pay annually for a {savingsPercentage}% discount.</p>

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
                                                            <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-semibold rounded">Save {savingsPercentage}%</span>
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

                                    {/* Combined Grid for Payment Methods */}
                                    {workspaceId && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {/* Account Credits */}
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
                                                        <p className="text-xs text-gray-500">${availableCredits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} available</p>
                                                    </div>
                                                </div>
                                            </label>

                                            {/* Saved Payment Cards */}
                                            {paymentMethods.map((method) => (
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
                                            ))}
                                            {paymentMethods.length === 0 && !loadingSubscription && (
                                                <div className="text-xs text-gray-500 p-4">
                                                    No saved payment methods yet.
                                                </div>
                                            )}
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
                <div className="bg-gradient-to-br from-gray-900 via-gray-900 to-blue-950 h-screen sticky top-0 p-6 px-12 text-white w-full overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <div className="text-white min-w-[350px] w-full max-w-lg">
                        <h2 className="text-lg font-bold mb-6 bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">Payment Summary</h2>

                        <div className="space-y-4 mb-6">
                            <div className="pb-4 border-b border-white/10">
                                <div className="flex items-baseline justify-between mb-1">
                                    <span className="text-xs text-white/70">Order Amount</span>
                                </div>
                                <div className="text-4xl font-bold bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                                    {isFreePlan ? 'FREE' : formatCurrency(billingCycle === 'annually' && annualPrice > 0 && !isPayAsYouGoPlan ? subtotalForDisplay : summaryAmount)}
                                </div>
                                {isPayAsYouGoPlan && (
                                    <p className="text-xs text-white/60 mt-1">Base price + usage</p>
                                )}
                            </div>

                            <div className="space-y-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-white/90">Subtotal</span>
                                    <span className="font-medium">
                                        {isFreePlan ? formatCurrency(0) : formatCurrency(subtotalForDisplay)}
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

                        {/* Payment Processing */}
                        {paymentLoading && (
                            <div className="flex flex-col items-center justify-center py-8 px-4 bg-white/5 border border-white/10 rounded-xl backdrop-blur-sm mb-6 animate-in fade-in slide-in-from-bottom-2">
                                <div className="relative w-16 h-16 mb-4">
                                    {/* Outer Spinner */}
                                    <div className="absolute inset-0 rounded-full border-4 border-blue-500/30"></div>
                                    <div className="absolute inset-0 rounded-full border-4 border-t-blue-500 animate-spin"></div>

                                    {/* Inner Lock Icon */}
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <svg className="w-6 h-6 text-blue-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                    </div>
                                </div>
                                <div className="text-center space-y-1">
                                    <h3 className="text-lg font-semibold text-white">Processing Payment</h3>
                                    <p className="text-sm text-blue-200/70">
                                        Please wait while we securely process your transaction...
                                    </p>
                                </div>
                            </div>
                        )}


                        {(!currentPlanId || !isFreePlan) && (
                            <div
                                className={`paypal-buttons-container duration-300 ${isCardFormVisible && 'bg-white p-4 pb-0 rounded-lg'}`}
                                style={{ display: paymentLoading ? 'none' : 'block' }}
                            >
                                <style>{`
                                                    .paypal-buttons-container {
                                                        max-width: 700px;
                                                        margin: 0 auto;
                                                    }
                                                `}</style>
                                <PayPalButtons
                                    style={{ layout: "vertical", color: "gold", shape: "rect", label: "paypal", height: 40, tagline: false }}
                                    disabled={summaryAmount <= 0}
                                    onClick={(data, actions) => {
                                        if (data.fundingSource === "card") {
                                            setIsCardFormVisible(true);
                                        } else {
                                            setIsCardFormVisible(false);
                                        }
                                        return actions.resolve();
                                    }}
                                    createOrder={async (data, actions) => {
                                        return actions.order.create({
                                            purchase_units: [
                                                {
                                                    amount: {
                                                        value: summaryAmount.toFixed(2),
                                                        currency_code: "USD",
                                                    },
                                                },
                                            ],
                                            payer: {
                                                name: {
                                                    given_name: billingFirstName,
                                                    surname: billingLastName,
                                                },
                                                email_address: billingEmail,
                                            },
                                            intent: "CAPTURE",
                                            application_context: {
                                                shipping_preference: 'NO_SHIPPING'
                                            }
                                        });
                                    }}
                                    onApprove={async (data: OnApproveData, actions: OnApproveActions) => {
                                        setPaymentLoading(true);
                                        let transactionId = '';
                                        let amount = '';

                                        try {
                                            const order = await actions.order?.capture();
                                            if (order && order.purchase_units && order.purchase_units.length > 0 && order.purchase_units[0].payments?.captures && order.purchase_units[0].payments.captures.length > 0) {
                                                const capture = order.purchase_units[0].payments.captures[0];
                                                transactionId = capture.id || '';
                                                amount = capture.amount?.value || '';

                                                if (isWorkRequest) {
                                                    await handleWorkRequestCheckout(transactionId, amount);
                                                } else if (currentPlanId) {
                                                    await handleChangePlan(transactionId, amount);
                                                } else {
                                                    await handleInstallApp(transactionId, amount);
                                                }
                                            } else {
                                                throw new Error("PayPal payment capture failed or returned empty.");
                                            }
                                        } catch (error: any) {
                                            console.error('Payment approval flow error:', error);

                                            // Attempt to refund if we have a transaction ID (meaning capture succeeded but our API failed)
                                            if (transactionId && amount) {
                                                await handleRefund(transactionId, amount);
                                            } else {
                                                setInstallError(error.response?.data?.message || error.message || "An error occurred during payment processing.");
                                            }
                                            setPaymentLoading(false);
                                            setIsCardFormVisible(false);
                                        }
                                    }}
                                    onCancel={() => {
                                        setIsCardFormVisible(false);
                                    }}
                                    onError={(err) => {
                                        console.error("PayPal error:", err);
                                        setInstallError("An error occurred with PayPal. Please try again.");
                                        setPaymentLoading(false);
                                    }}
                                />
                            </div>
                        )}



                        {!isCardFormVisible && (
                            <button
                                onClick={() => {
                                    if (isWorkRequest) {
                                        handleWorkRequestCheckout();
                                    } else if (currentPlanId) {
                                        handleChangePlan();
                                    } else {
                                        handleInstallApp();
                                    }
                                }}
                                disabled={installing || useNewPayment}
                                className="w-full mt-4 bg-gradient-to-r from-blue-600 to-blue-500 text-white py-3 rounded-lg text-sm font-semibold hover:from-blue-500 hover:to-blue-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {installing ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        {isWorkRequest ? 'Processing...' : currentPlanId ? 'Changing Plan...' : 'Installing...'}
                                    </>
                                ) : (
                                    isWorkRequest ? 'Pay Now' : currentPlanId ? 'Change Plan' : (localAppId || localProjectId) ? 'Install App' : 'Pay Now'
                                )}
                            </button>
                        )}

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

            {showRefundModal && refundDetails && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <HiOutlineCheckCircle className="w-6 h-6 text-green-600" />
                                <h3 className="text-lg font-semibold text-gray-900">Refund Processed</h3>
                            </div>
                            <button
                                onClick={() => setShowRefundModal(false)}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6">
                            <p className="text-sm text-gray-600 mb-4">
                                There was an issue completing your payment. Your payment has been successfully refunded. The funds should appear in your account within 3 business days. If not, please contact <a href="mailto:support@pepcut.com" className="text-primary hover:underline">support@pepcut.com</a>.
                            </p>
                            <div className="bg-gray-50 rounded-lg p-4 text-sm space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Refund Date:</span>
                                    <span className="font-medium text-gray-800">{refundDetails.date?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">Refund Amount:</span>
                                    <span className="font-semibold text-gray-800">${parseFloat(refundDetails.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className="flex justify-between items-start">
                                    <span className="text-gray-600">Transaction ID:</span>
                                    <span className="font-mono text-gray-800 text-right">{refundDetails.transactionId}</span>
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 mt-4">
                                Please save the Transaction ID for your records.
                            </p>
                        </div>

                        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-100">
                            <button
                                onClick={() => setShowRefundModal(false)}
                                className="px-4 py-1 text-sm font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                            >
                                Okay
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Workspace Selection Modal */}
            {showWorkspaceModal && !workspaceId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-100">
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h3 className="text-sm font-semibold text-gray-900">Select Workspace</h3>
                            <button
                                onClick={() => router.push('/dashboard')}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-3 max-h-[60vh] overflow-y-auto">
                            {workspacesLoading ? (
                                <div className="space-y-2">
                                    {[1, 2, 3].map(i => (
                                        <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                                    ))}
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    {workspacesData?.workspaces?.map((workspace: any) => (
                                        <button
                                            key={workspace.workspaceId}
                                            onClick={() => handleSelectWorkspace(workspace.workspaceId)}
                                            className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-blue-500 hover:bg-blue-50/50 transition-all group text-left bg-white"
                                        >
                                            <div className="flex items-center gap-3 truncate">
                                                {workspace.s3Url ? (
                                                    <img src={workspace.s3Url} alt="Workspace Logo" className="w-8 h-8 rounded object-cover flex-shrink-0" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-600 font-semibold text-xs uppercase flex-shrink-0 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                                                        {workspace.companyName?.substring(0, 2)}
                                                    </div>
                                                )}
                                                <span className="text-sm font-medium text-gray-800 truncate z-10 block">
                                                    {workspace.companyName || "Unnamed Workspace"}
                                                </span>
                                            </div>
                                            <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50 text-center">
                            <p className="text-[11px] text-gray-500">Please select a workspace to continue with your checkout</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Project Selection Modal */}
            {showProjectModal && workspaceId && !localProjectId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-md shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-100">
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h3 className="text-sm font-semibold text-gray-900">Select Project</h3>
                            <button
                                onClick={() => router.push('/dashboard')}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-3 max-h-[60vh] overflow-y-auto">
                            {workspacesLoading ? (
                                <div className="space-y-2">
                                    {[1, 2, 3].map(i => (
                                        <div key={i} className="h-14 bg-gray-100 rounded-lg animate-pulse" />
                                    ))}
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    {workspacesData?.workspaces?.find((w: any) => w.workspaceId === workspaceId)?.websites?.map((website: any) => (
                                        <button
                                            key={website.id}
                                            onClick={() => handleSelectProject(website.id)}
                                            className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-blue-500 hover:bg-blue-50/50 transition-all group text-left bg-white"
                                        >
                                            <div className="flex items-center gap-3 truncate">
                                                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-600 font-semibold text-xs uppercase flex-shrink-0 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                                                    {website.name?.substring(0, 2) || "PR"}
                                                </div>
                                                <span className="text-sm font-medium text-gray-800 truncate z-10 block">
                                                    {website.name || "Unnamed Project"}
                                                </span>
                                            </div>
                                            <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
                                    ))}
                                    {(!workspacesData?.workspaces?.find((w: any) => w.workspaceId === workspaceId)?.websites || workspacesData?.workspaces?.find((w: any) => w.workspaceId === workspaceId)?.websites.length === 0) && (
                                        <div className="text-center p-4 text-sm text-gray-500">
                                            No projects found in this workspace.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50 text-center">
                            <p className="text-[11px] text-gray-500">Please select a project to continue with your checkout</p>
                        </div>
                    </div>
                </div>
            )}

            {/* App vs Project Conflict Modal */}
            {showAppConflictModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-md shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-gray-100">
                        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50">
                            <h3 className="text-sm font-semibold text-gray-900 text-center">Checkout Type</h3>
                        </div>

                        <div className="p-5 text-center">
                            <p className="text-sm text-gray-600 mb-6">
                                We noticed both an App and a Project selected. Are you trying to install an App?
                            </p>

                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => handleAppConflictResolution(true)}
                                    className="w-full py-2.5 px-4 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                                >
                                    Yes, I'm installing an App
                                </button>
                                <button
                                    onClick={() => handleAppConflictResolution(false)}
                                    className="w-full py-2.5 px-4 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                                >
                                    No, continue with Project
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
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
            <PayPalScriptProvider options={{
                clientId: PAYPAL_CONFIG.getClientId,
                currency: "USD",
                intent: "capture",
                "disable-funding": "paylater"
            }}>
                <CheckoutPageContent />
            </PayPalScriptProvider>
        </Suspense>
    );
}