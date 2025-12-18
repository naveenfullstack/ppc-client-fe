"use client"

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUser, getAuthToken, setUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { apiClient, API_ENDPOINTS } from "@/api";
import Toast from "@/shared/components/Toast";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import { IoCloudUploadOutline, IoImageOutline, IoAlertCircle, IoCheckmark } from "react-icons/io5";
import { AiOutlineLoading3Quarters } from "react-icons/ai";

interface Feature {
    id: string;
    name: string;
    unit: string;
    price: number;
    slug: string;
}

interface PricingPlan {
    id: string;
    name: string;
    description: string;
    features: Feature[];
    monthlyPrice: number;
    annualPrice: number;
    payAsYouGo: boolean;
    popular?: boolean;
}

export default function CreateAWorkspacePage() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState("");
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [pricingPlans, setPricingPlans] = useState<PricingPlan[]>([]);
    const [loadingPlans, setLoadingPlans] = useState(true);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [assetId, setAssetId] = useState("");
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
    const [formData, setFormData] = useState({
        companyName: ""
    });

    const steps = [
        { number: 1, title: "Workspace Info", description: "Logo & name" },
        { number: 2, title: "Choose Plan", description: "Select pricing" }
    ];

    const [branches, setBranches] = useState([
        { id: 1, branchName: "", location: "", country: "", googleMapsUrl: "", noPhysicalLocation: false }
    ]);

    useEffect(() => {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
            fetchPricingPlans();
        }
    }, [router]);

    const fetchPricingPlans = async () => {
        try {
            setLoadingPlans(true);
            const billingId = "0a0e11d0-2420-4383-aeda-c2a09c65004a";
            console.log("Fetching pricing plans for billing ID:", billingId);
            const response = await apiClient.get(API_ENDPOINTS.BILLING_BY_ID(billingId));

            console.log("Billing API response:", response.data);

            // Handle both response structures: direct plans or nested in billing
            const plansData = response.data?.billing?.plans || response.data?.plans;

            if (plansData && plansData.length > 0) {
                const plans = plansData.map((plan: any) => ({
                    id: plan.id,
                    name: plan.name,
                    description: plan.description,
                    features: plan.features,
                    monthlyPrice: plan.monthlyPrice,
                    annualPrice: plan.annualPrice,
                    payAsYouGo: plan.payAsYouGo || false,
                    popular: plan.payAsYouGo
                }));
                console.log("Mapped plans:", plans);
                setPricingPlans(plans);
                // Set the pay-as-you-go plan as selected by default, otherwise select first plan
                const payAsYouGoPlan = plans.find((p: PricingPlan) => p.payAsYouGo);
                if (payAsYouGoPlan) {
                    setSelectedPlan(payAsYouGoPlan.id);
                    console.log("Selected pay-as-you-go plan:", payAsYouGoPlan.id);
                } else if (plans.length > 0) {
                    setSelectedPlan(plans[0].id);
                    console.log("Selected first plan:", plans[0].id);
                }
            } else {
                console.warn("No plans found in response");
            }
        } catch (error) {
            console.error("Failed to fetch pricing plans:", error);
        } finally {
            setLoadingPlans(false);
        }
    };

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (currentStep < 2) {
            // Upload logo to S3 before moving to next step
            if (logoFile) {
                try {
                    setUploadingLogo(true);
                    setUploadProgress(0);

                    const result = await uploadToS3(logoFile, {
                        onProgress: (progress) => setUploadProgress(progress),
                        onError: (error) => {
                            console.error("Upload error:", error);
                            setToast({ message: `Failed to upload logo: ${error.message}`, type: 'error' });
                        },
                        onSuccess: (uploadedAssetId) => {
                            console.log("Logo uploaded successfully, assetId:", uploadedAssetId);
                        }
                    });

                    if (result.success && result.assetId) {
                        setAssetId(result.assetId);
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
                const workspaceData = {
                    assetId: assetId,
                    companyName: formData.companyName,
                    billingID: billingId,
                    planID: selectedPlan
                };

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

    return (
        <div className="flex min-h-screen text-black">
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
                                                onClick={fetchPricingPlans}
                                                className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                            >
                                                Try Again
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="grid md:grid-cols-2 gap-4">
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
                                disabled={(currentStep === 2 && !selectedPlan) || uploadingLogo}
                                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {uploadingLogo ? (
                                    <span className="flex items-center gap-2">
                                        <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                        Uploading...
                                    </span>
                                ) : currentStep === 2 ? 'Create Workspace' : 'Continue'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
};