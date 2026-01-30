"use client"

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

// Extend Window interface for TwoPayClient
declare global {
    interface Window {
        TwoPayClient: any;
    }
}

import { useSearchParams } from 'next/navigation';

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { isAuthenticated, getUser, getAuthToken, setUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { apiClient, API_ENDPOINTS, CLIENT_BASE_URL } from "@/api";
import Toast from "@/shared/components/Toast";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import { IoCloudUploadOutline, IoImageOutline, IoAlertCircle, IoCheckmark } from "react-icons/io5";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useBilling, PricingPlan } from "@/shared/hooks/useBilling";

function CreateAWorkspaceContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const planIdFromUrl = searchParams.get('planId');
    const isAnnualFromUrl = searchParams.get('isAnnual');
    const [checking, setChecking] = useState(true);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState("");
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(isAnnualFromUrl === 'false' ? 'monthly' : 'annual');
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const { data: billingData, isLoading: loadingPlans, error: billingError, refetch: refetchBilling } = useBilling("0a0e11d0-2420-4383-aeda-c2a09c65004a");
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [assetId, setAssetId] = useState("");
    const [s3Url, setS3Url] = useState("");
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
    const [formData, setFormData] = useState({
        companyName: "",
        cardholderName: ""
    });
    const [paymentMethod, setPaymentMethod] = useState({
        cardNumber: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: ''
    });
    const [twoPayReady, setTwoPayReady] = useState(false);
    const [tokenizing, setTokenizing] = useState(false);
    const jsPaymentClientRef = useRef<any>(null);
    const componentRef = useRef<any>(null);
    const [agreeToPolicies, setAgreeToPolicies] = useState(false);

    useEffect(() => {
        if (twoPayReady && currentStep === 3 && requiresPayment()) {
            if (!window.TwoPayClient) return;

            // If component already exists, just try to mount it again if needed, 
            // but simpler to recreate it to ensure it binds to the new DOM element.
            // So we don't check componentRef.current here because the cleanup clears it.

            try {
                const merchantCode = process.env.NEXT_PUBLIC_2CHECKOUT_MERCHANT_CODE;
                // Initialize the JS Payments SDK client.
                const client = new window.TwoPayClient(merchantCode);
                jsPaymentClientRef.current = client;

                // Create the component that will hold the card fields.
                const component = client.components.create('card');

                // Mount the card fields component in the desired HTML tag.
                component.mount('#card-element');
                componentRef.current = component;
            } catch (error) {
                console.error('Error initializing 2Pay.js:', error);
            }
        }

        return () => {
            // Cleanup refs when unmounting or changing steps
            componentRef.current = null;
            jsPaymentClientRef.current = null;
        };
    }, [twoPayReady, currentStep, selectedPlan]);

    // Check if selected plan requires payment
    const requiresPayment = () => {
        return selectedPlan === '0de858b2-e179-4255-8561-8f488897618d' || // Business plan
            selectedPlan === '5e09c236-2b70-41d9-8490-cd9c592c800c';   // Pay As You Go plan
    };

    // Determine if we should skip step 2 (when planId is in URL)
    const skipPlanSelection = planIdFromUrl !== null;

    const steps = skipPlanSelection
        ? (requiresPayment() ? [
            { number: 1, title: "Workspace Info", description: "Logo & name" },
            { number: 3, title: "Payment Details", description: "Card information" }
        ] : [
            { number: 1, title: "Workspace Info", description: "Logo & name" }
        ])
        : (requiresPayment() ? [
            { number: 1, title: "Workspace Info", description: "Logo & name" },
            { number: 2, title: "Choose Plan", description: "Select pricing" },
            { number: 3, title: "Payment Details", description: "Card information" }
        ] : [
            { number: 1, title: "Workspace Info", description: "Logo & name" },
            { number: 2, title: "Choose Plan", description: "Select pricing" }
        ]);

    const [branches, setBranches] = useState([
        { id: 1, branchName: "", location: "", country: "", googleMapsUrl: "", noPhysicalLocation: false }
    ]);

    // Get pricing plans from React Query cache
    const pricingPlans = billingData?.billing?.plans || [];

    useEffect(() => {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
        }
    }, [router]);

    // Auto-select plan from URL or default to Business plan
    useEffect(() => {
        if (pricingPlans.length > 0 && !selectedPlan) {
            // If planId is in URL, use it
            if (planIdFromUrl) {
                const planFromUrl = pricingPlans.find((p: PricingPlan) => p.id === planIdFromUrl);
                if (planFromUrl) {
                    setSelectedPlan(planIdFromUrl);
                } else {
                    // If planId in URL is invalid, fall back to default
                    console.warn(`Invalid planId in URL: ${planIdFromUrl}`);
                    const businessPlan = pricingPlans.find((p: PricingPlan) => p.id === '0de858b2-e179-4255-8561-8f488897618d');
                    if (businessPlan) {
                        setSelectedPlan(businessPlan.id);
                    } else {
                        setSelectedPlan(pricingPlans[0].id);
                    }
                }
            } else {
                // Default behavior when no planId in URL
                const businessPlan = pricingPlans.find((p: PricingPlan) => p.id === '0de858b2-e179-4255-8561-8f488897618d');
                if (businessPlan) {
                    setSelectedPlan(businessPlan.id);
                } else {
                    setSelectedPlan(pricingPlans[0].id);
                }
            }
        }
    }, [pricingPlans, selectedPlan, planIdFromUrl]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleLogoFile = (file: File) => {
        // Validate file
        const validation = validateFile(file, {
            allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp', 'image/bmp'],
            maxSizeMB: 10
        });

        if (!validation.valid) {
            setMessage({ text: validation.error || 'Invalid file', type: 'error' });
            return;
        }

        setLogoFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setLogoPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleLogoFile(file);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) {
            handleLogoFile(file);
        }
    };

    const handleBranchChange = (id: number, field: string, value: string) => {
        setBranches(prev => prev.map(branch =>
            branch.id === id ? { ...branch, [field]: value } : branch
        ));
    };

    const addBranch = () => {
        const newId = branches.length > 0 ? Math.max(...branches.map(b => b.id)) + 1 : 1;
        setBranches(prev => [...prev, { id: newId, branchName: "", location: "", country: "", googleMapsUrl: "", noPhysicalLocation: false }]);
    };

    const removeBranch = (id: number) => {
        if (branches.length > 1) {
            setBranches(prev => prev.filter(branch => branch.id !== id));
        }
    };

    const formatCardNumber = (value: string) => {
        const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
        const matches = v.match(/\d{4,16}/g);
        const match = (matches && matches[0]) || '';
        const parts = [];
        for (let i = 0, len = match.length; i < len; i += 4) {
            parts.push(match.substring(i, i + 4));
        }
        if (parts.length) {
            return parts.join(' ');
        } else {
            return value;
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Determine the final step based on whether we're skipping step 2
        const totalSteps = skipPlanSelection
            ? (requiresPayment() ? 3 : 1)
            : (requiresPayment() ? 3 : 2);

        if (currentStep < totalSteps) {
            // Upload logo to S3 before moving to next step (only on step 1)
            if (currentStep === 1 && logoFile) {
                try {
                    setUploadingLogo(true);
                    setUploadProgress(0);

                    const result = await uploadToS3(logoFile, {
                        onProgress: (progress) => setUploadProgress(progress),
                        onError: (error) => {
                            console.error("Upload error:", error);
                            setMessage({ text: `Failed to upload logo: ${error.message}`, type: 'error' });
                        },
                        onSuccess: (uploadedAssetId, uploadedS3Url) => {
                            // Logo uploaded successfully
                        }
                    });

                    if (result.success && result.assetId && result.s3Url) {
                        setAssetId(result.assetId);
                        setS3Url(result.s3Url);
                    } else {
                        setMessage({ text: `Failed to upload logo: ${result.error}`, type: 'error' });
                        setUploadingLogo(false);
                        setUploadProgress(0);
                        return;
                    }
                } catch (error: any) {
                    console.error("Failed to upload logo:", error);
                    setMessage({ text: `Failed to upload logo: ${error.message}`, type: 'error' });
                    setUploadingLogo(false);
                    setUploadProgress(0);
                    return;
                } finally {
                    setUploadingLogo(false);
                    setUploadProgress(0);
                }
            }

            // If skipping step 2 and on step 1, jump to step 3 (or finish if free plan)
            if (skipPlanSelection && currentStep === 1) {
                if (requiresPayment()) {
                    setCurrentStep(3);
                }
                // If free plan and skipping, we'll go to the else block to create workspace
            } else {
                setCurrentStep(prev => prev + 1);
            }
        } else {
            // Create workspace
            try {
                const billingId = "0a0e11d0-2420-4383-aeda-c2a09c65004a";
                const isPayAsYouGo = selectedPlan === '5e09c236-2b70-41d9-8490-cd9c592c800c';

                const workspaceData: any = {
                    assetId: assetId,
                    s3Url: s3Url,
                    companyName: formData.companyName,
                    billingID: billingId,
                    planID: selectedPlan
                };

                // Add isAnnual for paid plans (Pay As You Go is always monthly)
                if (requiresPayment()) {
                    workspaceData.isAnnual = isPayAsYouGo ? false : billingCycle === 'annual';
                }

                // Handle payment tokenization for paid plans
                if (requiresPayment()) {
                    setTokenizing(true);

                    try {
                        // Tokenize the card using TwoPayClient
                        const tokenResponse = await new Promise<any>((resolve, reject) => {
                            if (!jsPaymentClientRef.current || !componentRef.current) {
                                reject(new Error('Payment service not initialized. Please refresh and try again.'));
                                return;
                            }

                            jsPaymentClientRef.current.tokens.generate(componentRef.current, {
                                billing: {
                                    name: formData.cardholderName
                                }
                            })
                                .then((response: any) => {
                                    resolve(response);
                                })
                                .catch((error: any) => {
                                    console.error('2Pay.js error:', error);
                                    reject(error);
                                });
                        });

                        // Extract the token from 2Pay.js response
                        const token = tokenResponse.token;

                        // Add payment method with token and cardholder name
                        workspaceData.paymentMethod = {
                            token: token,
                            cardHolderName: formData.cardholderName
                        };

                        setTokenizing(false);
                    } catch (tokenError: any) {
                        console.error('Tokenization error:', tokenError);
                        setMessage({ text: `Card validation failed: ${tokenError.message}`, type: 'error' });
                        setTokenizing(false);
                        return; // Stop execution - do not make API call
                    }
                }

                // Only make API call if free plan OR tokenization succeeded for paid plans
                const response = await apiClient.post(API_ENDPOINTS.WORKSPACE, workspaceData, {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                });

                // Update local user data with new workspace and set as selected
                const currentUser = getUser();
                if (currentUser && response.data.workspace?.workspaceId) {
                    const newWorkspaceId = response.data.workspace.workspaceId;

                    // Update user with new workspace
                    const updatedUser = {
                        ...currentUser,
                        workspaces: [...(currentUser.workspaces || []), newWorkspaceId]
                    };
                    setUser(updatedUser);

                    // Set the newly created workspace as selected
                    document.cookie = `selectedWorkspace=${newWorkspaceId}; path=/; max-age=31536000`;
                }

                setMessage({ text: 'Workspace created successfully!', type: 'success' });
                setTimeout(() => {
                    // Full page refresh to reload all data with new workspace
                    window.location.href = "/dashboard";
                }, 1500);
            } catch (error: any) {
                console.error("Failed to create workspace:", error);
                const errorMessage = error.response?.data?.message || error.message || "Unknown error";
                setMessage({ text: `Failed to create workspace: ${errorMessage}`, type: 'error' });
            }
        }
    };

    const goToPreviousStep = () => {
        if (currentStep > 1) {
            // If we're on step 3 and skipped step 2, go back to step 1
            if (skipPlanSelection && currentStep === 3) {
                setCurrentStep(1);
            } else {
                setCurrentStep(prev => prev - 1);
            }
        }
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    const isSandbox = process.env.NEXT_PUBLIC_2CHECKOUT_SANDBOX === 'true';
    const scriptUrl = process.env.NEXT_PUBLIC_2CHECKOUT_SCRIPT_URL || '';

    return (
        <div className="flex min-h-screen text-black">
            <Script
                src={scriptUrl}
                onLoad={() => {
                    setTwoPayReady(true);
                }}
                onError={() => {
                    console.error('Failed to load payment service');
                    setMessage({ text: 'Failed to load payment service. Please refresh the page.', type: 'error' });
                }}
            />

            {(() => {
                const user = getUser();
                const hasWorkspaces = user?.workspaces && Array.isArray(user.workspaces) && user.workspaces.length > 0;
                return hasWorkspaces && (
                    <div className="min-[769px]:flex hidden w-full max-w-[250px]">
                        <DefaultSideMenu />
                    </div>
                );
            })()}

            <div className="w-full">
                <DefaultHeader />
                <div className="max-[769px]:p-4 p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">
                    {/* Header Section */}
                    <div className="space-y-2">
                        <h1 className="font-bold text-2xl text-gray-900">Create A Workspace</h1>
                        <p className="text-sm text-gray-600">Set up your new workspace with company details and preferences</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
                        {/* Step 1: Workspace Info */}
                        {currentStep === 1 && (
                            <div className="bg-white rounded-lg border border-gray-200">
                                <div className="p-6 border-b border-gray-200">
                                    <h3 className="text-base font-semibold text-gray-900">Workspace Information</h3>
                                    <p className="text-sm text-gray-500 mt-1">Upload your logo and name your workspace</p>
                                </div>
                                <div className="p-6 space-y-6">

                                    {/* Logo Upload */}
                                    <div className="space-y-3">
                                        <label className="block text-sm font-medium text-gray-700">
                                            Workspace Logo
                                        </label>
                                        <div className="flex items-center gap-4">
                                            <div
                                                className={`relative w-24 h-24 rounded border-2 ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'} flex items-center justify-center overflow-hidden transition-all flex-shrink-0`}
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                            >
                                                {logoPreview ? (
                                                    <>
                                                        <img
                                                            src={logoPreview}
                                                            alt="Logo Preview"
                                                            className="w-full h-full object-cover"
                                                        />
                                                        {uploadingLogo && (
                                                            <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center">
                                                                <div className="w-16 h-16 relative">
                                                                    <svg className="w-16 h-16 transform -rotate-90">
                                                                        <circle
                                                                            cx="32"
                                                                            cy="32"
                                                                            r="28"
                                                                            stroke="rgba(255,255,255,0.3)"
                                                                            strokeWidth="4"
                                                                            fill="none"
                                                                        />
                                                                        <circle
                                                                            cx="32"
                                                                            cy="32"
                                                                            r="28"
                                                                            stroke="white"
                                                                            strokeWidth="4"
                                                                            fill="none"
                                                                            strokeDasharray={`${2 * Math.PI * 28}`}
                                                                            strokeDashoffset={`${2 * Math.PI * 28 * (1 - uploadProgress / 100)}`}
                                                                            style={{ transition: 'stroke-dashoffset 0.3s ease' }}
                                                                        />
                                                                    </svg>
                                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                                        <span className="text-white text-sm font-semibold">{uploadProgress}%</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </>
                                                ) : (
                                                    <IoImageOutline className="w-12 h-12 text-gray-400" />
                                                )}
                                            </div>
                                            <div className="flex-1 space-y-2">
                                                <div className="flex gap-3">
                                                    <input
                                                        type="file"
                                                        id="logo"
                                                        accept="image/jpeg,image/jpg,image/png,image/svg+xml,image/gif,image/webp,image/bmp"
                                                        onChange={handleLogoUpload}
                                                        className="hidden"
                                                    />
                                                    <label
                                                        htmlFor="logo"
                                                        className="px-4 py-2 bg-primary text-white text-sm rounded hover:opacity-95 transition-opacity cursor-pointer font-medium inline-flex items-center gap-2"
                                                    >
                                                        <IoCloudUploadOutline className="w-4 h-4" />
                                                        Change Logo
                                                    </label>
                                                </div>
                                                <p className="text-xs text-gray-500">
                                                    We support PNG, JPEGs, SVG and GIFs under 10MB
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Workspace Name */}
                                    <div className="space-y-2">
                                        <label htmlFor="companyName" className="block text-sm font-medium text-gray-700">
                                            Workspace Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            id="companyName"
                                            name="companyName"
                                            value={formData.companyName}
                                            onChange={handleInputChange}
                                            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                            placeholder="Enter your workspace name"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Pricing Selection */}
                        {currentStep === 2 && (
                            <div className="bg-white rounded-lg border border-gray-200">
                                <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                                    <div>
                                        <h3 className="text-base font-semibold text-gray-900">Choose Your Plan</h3>
                                        <p className="text-sm text-gray-500 mt-1">Select the plan that best fits your needs</p>
                                    </div>
                                    {/* Billing Cycle Toggle */}
                                    <div className="inline-flex rounded-lg border border-gray-300 p-1 bg-gray-50">
                                        <button
                                            type="button"
                                            onClick={() => setBillingCycle('monthly')}
                                            className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${billingCycle === 'monthly'
                                                ? 'bg-white text-gray-900 shadow-sm'
                                                : 'text-gray-700 hover:text-gray-900'
                                                }`}
                                        >
                                            Monthly
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setBillingCycle('annual')}
                                            className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${billingCycle === 'annual'
                                                ? 'bg-white text-blue-600 shadow-sm'
                                                : 'text-gray-700 hover:text-gray-900'
                                                }`}
                                        >
                                            Annual
                                            {(() => {
                                                // Calculate average savings percentage from all paid plans
                                                const paidPlans = pricingPlans.filter((p: any) =>
                                                    p.monthlyPrice > 0 && p.annualPrice && p.id !== '5e09c236-2b70-41d9-8490-cd9c592c800c'
                                                );
                                                if (paidPlans.length > 0) {
                                                    const avgSavings = paidPlans.reduce((acc: number, p: any) => {
                                                        const monthlyYearly = p.monthlyPrice * 12;
                                                        const savings = ((monthlyYearly - p.annualPrice) / monthlyYearly) * 100;
                                                        return acc + savings;
                                                    }, 0) / paidPlans.length;
                                                    return (
                                                        <span className="ml-1.5 text-xs text-green-600 font-semibold">
                                                            Save {Math.round(avgSavings)}%
                                                        </span>
                                                    );
                                                }
                                                return null;
                                            })()}
                                        </button>
                                    </div>
                                </div>
                                <div className="p-6 space-y-4">
                                    {loadingPlans ? (
                                        <div className="flex justify-center items-center py-12">
                                            <AiOutlineLoading3Quarters className="animate-spin h-6 w-6 text-blue-600" />
                                        </div>
                                    ) : pricingPlans.length === 0 ? (
                                        <div className="text-center py-12">
                                            <IoAlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                            <p className="text-sm text-gray-500">No pricing plans available at the moment.</p>
                                            <button
                                                type="button"
                                                onClick={() => refetchBilling()}
                                                className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                            >
                                                Try Again
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="grid md:grid-cols-3 gap-4">
                                            {pricingPlans.map((plan) => (
                                                <div
                                                    key={plan.id}
                                                    onClick={() => setSelectedPlan(plan.id)}
                                                    className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${selectedPlan === plan.id
                                                        ? 'border-blue-600 bg-blue-50'
                                                        : 'border-gray-200 hover:border-gray-300 bg-white'
                                                        }`}
                                                >
                                                    {plan.popular && (
                                                        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                                                            <span className="bg-blue-600 text-white px-3 py-0.5 rounded-full text-xs font-semibold">
                                                                Most Popular
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className="flex items-start justify-between mb-3">
                                                        <div>
                                                            <h3 className="text-base font-semibold text-gray-900">{plan.name}</h3>
                                                            <p className="text-xs text-gray-500 mt-0.5">{plan.description}</p>
                                                        </div>
                                                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selectedPlan === plan.id
                                                            ? 'border-blue-600 bg-blue-600'
                                                            : 'border-gray-300'
                                                            }`}>
                                                            {selectedPlan === plan.id && (
                                                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                </svg>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="mb-3">
                                                        {(() => {
                                                            const isPayAsYouGo = plan.id === '5e09c236-2b70-41d9-8490-cd9c592c800c';
                                                            const isFree = plan.monthlyPrice === 0;

                                                            if (plan.payAsYouGo || isPayAsYouGo) {
                                                                const basePrice = plan.basePrice || 1.90;
                                                                return (
                                                                    <>
                                                                        <div className="text-2xl font-bold text-gray-900">Pay as you go</div>
                                                                        <p className="text-xs text-gray-500 mt-0.5">${basePrice.toFixed(2)} per month base fee + usage</p>
                                                                    </>
                                                                );
                                                            }

                                                            if (isFree) {
                                                                return <div className="text-2xl font-bold text-gray-900">FREE</div>;
                                                            }

                                                            // Calculate display price - if annual selected, show monthly cost (annual/12)
                                                            let displayPrice;
                                                            if (billingCycle === 'annual' && plan.annualPrice) {
                                                                displayPrice = (plan.annualPrice / 12);
                                                            } else {
                                                                displayPrice = plan.monthlyPrice;
                                                            }

                                                            return (
                                                                <>
                                                                    <div className="flex items-baseline gap-1">
                                                                        <span className="text-2xl font-bold text-gray-900">${displayPrice.toFixed(2)}</span>
                                                                        <span className="text-sm text-gray-500">/month</span>
                                                                    </div>
                                                                    {billingCycle === 'annual' && plan.monthlyPrice && plan.annualPrice && (
                                                                        <p className="text-xs text-green-600 mt-1 font-medium">
                                                                            Save ${((plan.monthlyPrice * 12) - plan.annualPrice).toFixed(2)}/year
                                                                        </p>
                                                                    )}
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                    <div className="space-y-2">
                                                        {plan.features.map((feature) => (
                                                            <div key={feature.id} className="flex items-start gap-2">
                                                                <IoCheckmark className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                                                                <div className="flex-1">
                                                                    <p className="text-sm text-gray-900">{feature.name}</p>
                                                                    {plan.payAsYouGo && feature.price > 0 && (
                                                                        <p className="text-xs text-gray-500">
                                                                            ${feature.price} per {feature.unit}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Step 3: Payment Details */}
                        {currentStep === 3 && requiresPayment() && (
                            <div className="bg-white rounded-lg border border-gray-200">
                                <div className="p-6 border-b border-gray-200">
                                    <h3 className="text-base font-semibold text-gray-900">Payment Details</h3>
                                    <p className="text-sm text-gray-500 mt-1">Enter your card information securely</p>
                                </div>
                                <div className="p-6 space-y-4">
                                    {/* Selected Plan Info */}
                                    {(() => {
                                        const selectedPlanData = pricingPlans.find((p: any) => p.id === selectedPlan);
                                        if (!selectedPlanData) return null;

                                        const isPayAsYouGo = selectedPlan === '5e09c236-2b70-41d9-8490-cd9c592c800c';
                                        // Show annual price if annual billing is selected, otherwise monthly price
                                        const isAnnualBilling = billingCycle === 'annual' && !isPayAsYouGo && selectedPlanData.annualPrice;
                                        const price = isAnnualBilling ? selectedPlanData.annualPrice : selectedPlanData.monthlyPrice;
                                        const billingPeriod = isAnnualBilling ? 'Annual' : 'Monthly';
                                        const priceLabel = isAnnualBilling ? '/year' : '/month';

                                        return (
                                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                                                <div className="flex items-center justify-between gap-4">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h4 className="text-sm font-semibold text-gray-900">Selected Plan</h4>
                                                            <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                                                                {billingPeriod}
                                                            </div>
                                                        </div>
                                                        <p className="text-lg font-bold text-blue-600">{selectedPlanData.name}</p>
                                                        {isPayAsYouGo && billingCycle === 'annual' && (
                                                            <p className="text-xs text-amber-600">
                                                                Note: Pay As You Go is billed monthly only
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="flex items-baseline gap-1 justify-end">
                                                            <span className="text-2xl font-bold text-gray-900">${price.toFixed(2)}</span>
                                                            <span className="text-sm text-gray-600">{priceLabel}</span>
                                                        </div>
                                                        {isAnnualBilling && selectedPlanData.monthlyPrice && (
                                                            <p className="text-xs text-green-600 font-medium mt-1 text-right">
                                                                You are saving ${((selectedPlanData.monthlyPrice * 12) - selectedPlanData.annualPrice).toFixed(2)} annually
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className="max-w-xl space-y-4">
                                        <div className="space-y-2 max-w-[551px]">
                                            <input
                                                type="text"
                                                id="cardholderName"
                                                name="cardholderName"
                                                value={formData.cardholderName}
                                                onChange={handleInputChange}
                                                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                placeholder="John Doe"
                                                required
                                                disabled={tokenizing}
                                            />
                                        </div>
                                        {/* Card Number, Expiry, CVV replaced by 2Pay.js component */}
                                        <div className="space-y-2">
                                            <div id="card-element" className="w-full min-h-[150px]">
                                                {/* 2Pay.js iframe will be mounted here */}
                                            </div>
                                        </div>

                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2 max-w-[551px]">
                                            <IoAlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                            <p className="text-xs text-blue-900">
                                                Your payment information is encrypted and secure with 2checkout. We use industry-standard security measures to protect your data.
                                            </p>
                                        </div>

                                        {/* Terms and Conditions Checkbox */}
                                        <div className="pt-4 border-t border-gray-200">
                                            <div className="flex items-start gap-2">
                                                <input
                                                    id="policies"
                                                    type="checkbox"
                                                    checked={agreeToPolicies}
                                                    onChange={(e) => setAgreeToPolicies(e.target.checked)}
                                                    className="w-4 h-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500 mt-0.5"
                                                    required
                                                />
                                                <label htmlFor="policies" className="text-sm text-gray-700 flex flex-wrap items-center gap-1">
                                                    I agree to the{' '}
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(`${CLIENT_BASE_URL}/terms-and-conditions`, '_blank')}
                                                        className="text-blue-600 hover:text-blue-700 hover:underline transition-colors font-medium"
                                                    >
                                                        Terms and Conditions
                                                    </button>
                                                    ,{' '}
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(`${CLIENT_BASE_URL}/refund-policy`, '_blank')}
                                                        className="text-blue-600 hover:text-blue-700 hover:underline transition-colors font-medium"
                                                    >
                                                        Refund Policy
                                                    </button>
                                                    {' '}and{' '}
                                                    <button
                                                        type="button"
                                                        onClick={() => window.open(`${CLIENT_BASE_URL}/privacy-policy`, '_blank')}
                                                        className="text-blue-600 hover:text-blue-700 hover:underline transition-colors font-medium"
                                                    >
                                                        Privacy Policy
                                                    </button>
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={currentStep === 1 ? () => router.back() : goToPreviousStep}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium"
                            >
                                {currentStep === 1 ? 'Cancel' : 'Back'}
                            </button>
                            <div className="flex gap-1.5">
                                {steps.map((step) => (
                                    <div
                                        key={step.number}
                                        className={`h-1.5 rounded-full transition-all ${currentStep >= step.number ? 'w-6 bg-blue-600' : 'w-1.5 bg-gray-300'
                                            }`}
                                    />
                                ))}
                            </div>
                            <button
                                type="submit"
                                disabled={
                                    (currentStep === 2 && !selectedPlan) ||
                                    (currentStep === 3 && requiresPayment() && (!twoPayReady || !formData.cardholderName.trim() || !agreeToPolicies)) ||
                                    uploadingLogo ||
                                    tokenizing
                                }
                                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {uploadingLogo ? (
                                    <span className="flex items-center gap-2">
                                        <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                        Uploading...
                                    </span>
                                ) : tokenizing ? (
                                    <span className="flex items-center gap-2">
                                        <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                        Validating...
                                    </span>
                                ) : currentStep === (requiresPayment() ? 3 : 2) ? 'Create Workspace' : 'Continue'}
                            </button>
                        </div>

                        {/* Message Display */}
                        {message && (
                            <div className={`mt-4 p-4 rounded-lg border ${message.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
                                message.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
                                    message.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
                                        'bg-blue-50 border-blue-200 text-blue-800'
                                }`}>
                                <div className="flex items-start gap-3">
                                    {message.type === 'error' && <IoAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                                    {message.type === 'success' && <IoCheckmark className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                                    {message.type === 'warning' && <IoAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                                    {message.type === 'info' && <IoAlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                                    <div className="flex-1">
                                        <p className="text-sm font-medium">{message.text}</p>
                                    </div>
                                    <button
                                        onClick={() => setMessage(null)}
                                        className="text-current hover:opacity-70 transition-opacity"
                                    >
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        )}
                    </form>
                </div>
            </div>
        </div>
    )
}

export default function CreateAWorkspacePage() {
    return (
        <Suspense fallback={<Loader message="Loading workspace creation..." />}>
            <CreateAWorkspaceContent />
        </Suspense>
    );
};