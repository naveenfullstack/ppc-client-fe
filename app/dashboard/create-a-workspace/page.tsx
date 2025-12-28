"use client"

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

// Extend Window interface for TwoPayClient
declare global {
    interface Window {
        TwoPayClient: any;
    }
}

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { isAuthenticated, getUser, getAuthToken, setUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { apiClient, API_ENDPOINTS } from "@/api";
import Toast from "@/shared/components/Toast";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import { IoCloudUploadOutline, IoImageOutline, IoAlertCircle, IoCheckmark } from "react-icons/io5";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useBilling, PricingPlan } from "@/shared/hooks/useBilling";

export default function CreateAWorkspacePage() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState("");
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const { data: billingData, isLoading: loadingPlans, error: billingError, refetch: refetchBilling } = useBilling();
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [assetId, setAssetId] = useState("");
    const [s3Url, setS3Url] = useState("");
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
    const [formData, setFormData] = useState({
        companyName: ""
    });
    const [paymentMethod, setPaymentMethod] = useState({
        cardNumber: '',
        cardholderName: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: ''
    });
    const [twoPayReady, setTwoPayReady] = useState(false);
    const [tokenizing, setTokenizing] = useState(false);
    const jsPaymentClientRef = useRef<any>(null);
    const componentRef = useRef<any>(null);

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
                console.log('2Pay.js component mounted');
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

    const steps = requiresPayment() ? [
        { number: 1, title: "Workspace Info", description: "Logo & name" },
        { number: 2, title: "Choose Plan", description: "Select pricing" },
        { number: 3, title: "Payment Details", description: "Card information" }
    ] : [
        { number: 1, title: "Workspace Info", description: "Logo & name" },
        { number: 2, title: "Choose Plan", description: "Select pricing" }
    ];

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

    // Auto-select pay-as-you-go plan or first plan when plans are loaded
    useEffect(() => {
        if (pricingPlans.length > 0 && !selectedPlan) {
            const payAsYouGoPlan = pricingPlans.find((p: PricingPlan) => p.payAsYouGo);
            if (payAsYouGoPlan) {
                setSelectedPlan(payAsYouGoPlan.id);
            } else {
                setSelectedPlan(pricingPlans[0].id);
            }
        }
    }, [pricingPlans, selectedPlan]);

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
            setToast({ message: validation.error || 'Invalid file', type: 'error' });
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
        const totalSteps = requiresPayment() ? 3 : 2;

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
                            setToast({ message: `Failed to upload logo: ${error.message}`, type: 'error' });
                        },
                        onSuccess: (uploadedAssetId, uploadedS3Url) => {
                            console.log("Logo uploaded successfully, assetId:", uploadedAssetId);
                            console.log("S3 URL:", uploadedS3Url);
                        }
                    });

                    if (result.success && result.assetId && result.s3Url) {
                        setAssetId(result.assetId);
                        setS3Url(result.s3Url);
                    } else {
                        setToast({ message: `Failed to upload logo: ${result.error}`, type: 'error' });
                        setUploadingLogo(false);
                        setUploadProgress(0);
                        return;
                    }
                } catch (error: any) {
                    console.error("Failed to upload logo:", error);
                    setToast({ message: `Failed to upload logo: ${error.message}`, type: 'error' });
                    setUploadingLogo(false);
                    setUploadProgress(0);
                    return;
                } finally {
                    setUploadingLogo(false);
                    setUploadProgress(0);
                }
            }
            setCurrentStep(prev => prev + 1);
        } else {
            // Create workspace
            try {
                const billingId = "0a0e11d0-2420-4383-aeda-c2a09c65004a";
                const workspaceData: any = {
                    assetId: assetId,
                    s3Url: s3Url,
                    companyName: formData.companyName,
                    billingID: billingId,
                    planID: selectedPlan
                };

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

                            const billingDetails = {
                                billing: {
                                    name: paymentMethod.cardholderName
                                }
                            };

                            jsPaymentClientRef.current.tokens.generate(componentRef.current, billingDetails)
                                .then((response: any) => {
                                    console.log('2Pay.js response:', response);
                                    resolve(response);
                                })
                                .catch((error: any) => {
                                    console.error('2Pay.js error:', error);
                                    reject(error);
                                });
                        });

                        // Extract card details if available
                        const token = tokenResponse.token;
                        const cardDetails = tokenResponse.card || {};
                        let expiryMonth = 0;
                        let expiryYear = 0;

                        if (cardDetails.expirationDate) {
                            // Format is usually MM/YY or MM/YYYY
                            const parts = cardDetails.expirationDate.split('/');
                            if (parts.length === 2) {
                                expiryMonth = parseInt(parts[0], 10);
                                expiryYear = parseInt(parts[1], 10);
                                // Normalize 2-digit year to 4-digit
                                if (expiryYear < 100) expiryYear += 2000;
                            }
                        }

                        // Tokenization successful - add payment method to workspace data
                        workspaceData.paymentMethod = {
                            token: token,
                            type: cardDetails.type || 'card',
                            last4: cardDetails.last4 || '****',
                            expiryMonth: expiryMonth,
                            expiryYear: expiryYear,
                            cardHolderName: paymentMethod.cardholderName
                        };

                        setTokenizing(false);
                        console.log("Card tokenized successfully");
                    } catch (tokenError: any) {
                        console.error('Tokenization error:', tokenError);
                        setToast({ message: `Card validation failed: ${tokenError.message}`, type: 'error' });
                        setTokenizing(false);
                        return; // Stop execution - do not make API call
                    }
                }

                // Only make API call if free plan OR tokenization succeeded for paid plans
                console.log("Creating workspace with data:", workspaceData);

                const response = await apiClient.post(API_ENDPOINTS.WORKSPACE, workspaceData, {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                });

                console.log("Workspace created successfully:", response.data);

                // Update local user data with new workspace
                const currentUser = getUser();
                if (currentUser && response.data.workspace?.workspaceId) {
                    const updatedUser = {
                        ...currentUser,
                        workspaces: [...(currentUser.workspaces || []), response.data.workspace.workspaceId]
                    };
                    setUser(updatedUser);
                }

                setToast({ message: 'Workspace created successfully!', type: 'success' });
                setTimeout(() => {
                    router.push("/dashboard");
                }, 1500);
            } catch (error: any) {
                console.error("Failed to create workspace:", error);
                const errorMessage = error.response?.data?.message || error.message || "Unknown error";
                setToast({ message: `Failed to create workspace: ${errorMessage}`, type: 'error' });
            }
        }
    };

    const goToPreviousStep = () => {
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
        }
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    const isSandbox = process.env.NEXT_PUBLIC_2CHECKOUT_SANDBOX === 'true';
    const scriptUrl = 'https://2pay-js.2checkout.com/v1/2pay.js';

    return (
        <div className="flex min-h-screen text-black">
            <Script
                src={scriptUrl}
                onLoad={() => {
                    setTwoPayReady(true);
                    console.log('2Pay.js loaded successfully');
                }}
                onError={() => {
                    console.error('Failed to load payment service');
                    setToast({ message: 'Failed to load payment service. Please refresh the page.', type: 'error' });
                }}
            />
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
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
                                <div className="p-6 border-b border-gray-200">
                                    <h3 className="text-base font-semibold text-gray-900">Choose Your Plan</h3>
                                    <p className="text-sm text-gray-500 mt-1">Select the plan that best fits your needs</p>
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
                                                        <div className="text-2xl font-bold text-gray-900">
                                                            {plan.payAsYouGo ? 'Pay as you go' : plan.monthlyPrice === 0 ? 'FREE' : `$${plan.monthlyPrice}`}
                                                        </div>
                                                        {!plan.payAsYouGo && plan.monthlyPrice > 0 && (
                                                            <p className="text-xs text-gray-500 mt-0.5">per month</p>
                                                        )}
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
                                    <div className="max-w-xl space-y-4">
                                        {/* Card Holder Name */}
                                        <div className="space-y-2 max-w-[551px]">
                                            <label htmlFor="cardholderName" className="block text-sm font-medium text-gray-700">
                                                Cardholder Name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                id="cardholderName"
                                                value={paymentMethod.cardholderName}
                                                onChange={(e) => setPaymentMethod({ ...paymentMethod, cardholderName: e.target.value })}
                                                className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                placeholder="John Doe"
                                                required
                                            />
                                        </div>

                                        {/* Card Number, Expiry, CVV replaced by 2Pay.js component */}
                                        <div className="space-y-2">
                                            <label className="block text-sm font-medium text-gray-700">
                                                Card Details <span className="text-red-500">*</span>
                                            </label>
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
                                    (currentStep === 3 && requiresPayment() && (!paymentMethod.cardholderName || !twoPayReady)) ||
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
                    </form>
                </div>
            </div>
        </div>
    )
};