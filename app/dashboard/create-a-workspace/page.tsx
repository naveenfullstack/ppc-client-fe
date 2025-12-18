"use client"

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import { apiClient, API_ENDPOINTS } from "@/api";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import Toast from "@/shared/components/Toast";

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
        // Allowed image types
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp', 'image/bmp'];

        if (file) {
            // Check if file type is allowed
            if (!allowedTypes.includes(file.type)) {
                setToast({ message: 'Invalid file type. Please upload an image file (JPEG, JPG, PNG, SVG, GIF, WebP, or BMP).', type: 'error' });
                return;
            }

            // Check file size (max 10MB)
            const maxSize = 10 * 1024 * 1024; // 10MB in bytes
            if (file.size > maxSize) {
                setToast({ message: 'File size exceeds 10MB. Please choose a smaller file.', type: 'error' });
                return;
            }

            setLogoFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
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

    const uploadLogoToS3 = async (file: File): Promise<string> => {
        try {
            const user = getUser();
            const userId = user?.userId || 'anonymous';

            const bucketName = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}-${process.env.NEXT_PUBLIC_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;
            // Remove spaces and special characters from filename
            const sanitizedFileName = file.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
            const assetId = `${Date.now()}-${sanitizedFileName.split('.')[0]}`;
            const fileExtension = sanitizedFileName.split('.').pop();
            const fileName = `assets/${assetId}.${fileExtension}`;

            console.log('Uploading to bucket:', bucketName);
            console.log('File name:', fileName);
            console.log('User ID:', userId);
            console.log('File size:', file.size, 'bytes');
            console.log('Region:', process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION);

            // Calculate progress speed based on file size
            // Smaller files = faster progress, larger files = slower progress
            const fileSizeInMB = file.size / (1024 * 1024);
            let initialSpeed = 50; // milliseconds between updates for 0-60%
            let finalSpeed = 100; // milliseconds between updates for 60-95%
            let maxProgress = 95; // Stop at 95% instead of 99% for large files

            if (fileSizeInMB < 0.5) {
                // Very small files (< 500KB) - fast progress
                initialSpeed = 30;
                finalSpeed = 50;
                maxProgress = 98;
            } else if (fileSizeInMB < 2) {
                // Small files (500KB - 2MB) - normal progress
                initialSpeed = 50;
                finalSpeed = 100;
                maxProgress = 97;
            } else if (fileSizeInMB < 5) {
                // Medium files (2MB - 5MB) - slower progress
                initialSpeed = 80;
                finalSpeed = 150;
                maxProgress = 95;
            } else {
                // Large files (5MB - 10MB) - much slower progress
                initialSpeed = 120;
                finalSpeed = 250;
                maxProgress = 90;
            }

            console.log(`File size: ${fileSizeInMB.toFixed(2)}MB, Progress speeds: ${initialSpeed}ms / ${finalSpeed}ms, Max: ${maxProgress}%`);

            const s3Client = new S3Client({
                region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1',
                credentials: {
                    accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                    secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
                },
                // Add these options to help with CORS
                forcePathStyle: false,
            });

            const fileBuffer = await file.arrayBuffer();

            // Smooth progress animation from 0 to 60%
            const progressTo60 = setInterval(() => {
                setUploadProgress(prev => {
                    if (prev >= 60) {
                        clearInterval(progressTo60);
                        return 60;
                    }
                    return prev + 2;
                });
            }, initialSpeed);

            const command = new PutObjectCommand({
                Bucket: bucketName,
                Key: fileName,
                Body: new Uint8Array(fileBuffer),
                ContentType: file.type,
                Metadata: {
                    'assetid': assetId,
                    'filename': sanitizedFileName,
                    'filesize': file.size.toString(),
                    'filetype': file.type,
                    'uploadedby': userId,
                    'uploadedat': new Date().toISOString()
                }
            });

            // Start upload and smooth progress from 60 to maxProgress%
            const uploadPromise = s3Client.send(command);

            const progressToMax = setInterval(() => {
                setUploadProgress(prev => {
                    if (prev >= maxProgress) {
                        clearInterval(progressToMax);
                        return maxProgress;
                    }
                    return prev + 1;
                });
            }, finalSpeed);

            // Wait for upload to complete
            await uploadPromise;

            // Clear any remaining intervals and set to 100%
            clearInterval(progressTo60);
            clearInterval(progressToMax);
            setUploadProgress(100);

            // Extract assetId from fileName (format: assets/{assetId}.{extension})
            const extractedAssetId = fileName.split('/')[1].split('.')[0];
            console.log('Upload successful, assetId:', extractedAssetId);
            return extractedAssetId;
        } catch (error: any) {
            console.error("Error uploading logo to S3:", error);
            console.error("Error details:", {
                message: error.message,
                code: error.code,
                statusCode: error.$metadata?.httpStatusCode,
            });
            setUploadProgress(0);
            throw error;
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
                    const uploadedAssetId = await uploadLogoToS3(logoFile);
                    setAssetId(uploadedAssetId);
                    console.log("Logo uploaded to S3, assetId:", uploadedAssetId);
                } catch (error: any) {
                    console.error("Failed to upload logo:", error);
                    const errorMessage = error.message || error.code || "Unknown error";
                    setToast({ message: `Failed to upload logo: ${errorMessage}`, type: 'error' });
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
                        'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('pepcut_auth_token') : ''}`
                    }
                });

                console.log("Workspace created successfully:", response.data);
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
            <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>

            <div className="w-full">
                <DefaultHeader />
                <div className="max-[769px]:p-4 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)]">
                    {/* Header Section */}
                    <div className="space-y-2">
                        <h1 className="font-bold text-3xl text-gray-900">Create A Workspace</h1>
                        <p className="text-gray-600">Set up your new workspace with company details and preferences</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Step 1: Workspace Info */}
                        {currentStep === 1 && (
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                                <div className="p-8 space-y-6">
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">Workspace Information</h2>
                                        <p className="text-sm text-gray-500 mt-1">Upload your logo and name your workspace</p>
                                    </div>

                                    {/* Logo Upload */}
                                    <div className="space-y-4">
                                        <label className="block text-sm font-medium text-gray-700">
                                            Workspace Logo
                                        </label>
                                        <div className="flex items-center gap-6">
                                            <div
                                                className="relative"
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                                onDrop={handleDrop}
                                            >
                                                {logoPreview ? (
                                                    <div className="relative w-32 h-32">
                                                        <img src={logoPreview} alt="Logo preview" className="w-32 h-32 object-cover rounded-xl border-2 border-gray-200" />
                                                        {uploadingLogo && (
                                                            <div className="absolute inset-0 bg-black bg-opacity-50 rounded-xl flex flex-col items-center justify-center">
                                                                <div className="w-16 h-16 relative">
                                                                    <svg className="w-16 h-16 transform -rotate-90">
                                                                        <circle
                                                                            cx="32"
                                                                            cy="32"
                                                                            r="28"
                                                                            stroke="rgba(255,255,255,0.2)"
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
                                                                            className="transition-all duration-300"
                                                                        />
                                                                    </svg>
                                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                                        <span className="text-white text-xs font-bold">{uploadProgress}%</span>
                                                                    </div>
                                                                </div>
                                                                <p className="text-white text-xs mt-2">Uploading...</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className={`w-32 h-32 rounded-xl border-2 border-dashed flex items-center justify-center transition-colors ${isDragging
                                                        ? 'border-blue-500 bg-blue-50'
                                                        : 'border-gray-300 bg-gray-50'
                                                        }`}>
                                                        <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1">
                                                <input
                                                    type="file"
                                                    id="logo"
                                                    accept="image/jpeg,image/jpg,image/png,image/svg+xml,image/gif,image/webp,image/bmp"
                                                    onChange={handleLogoUpload}
                                                    className="hidden"
                                                />
                                                <label
                                                    htmlFor="logo"
                                                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                                                >
                                                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                                    </svg>
                                                    Upload Logo
                                                </label>
                                                <p className="text-xs text-gray-500 mt-2">JPEG, PNG, SVG, GIF, WebP, or BMP. Max 10MB. Or drag and drop.</p>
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
                                            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all text-sm bg-white"
                                            placeholder="Enter your workspace name"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Step 2: Pricing Selection */}
                        {currentStep === 2 && (
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                                <div className="p-8 space-y-6">
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">Choose Your Plan</h2>
                                        <p className="text-sm text-gray-500 mt-1">Select the plan that best fits your needs</p>
                                    </div>

                                    {loadingPlans ? (
                                        <div className="flex justify-center items-center py-12">
                                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                                        </div>
                                    ) : pricingPlans.length === 0 ? (
                                        <div className="flex flex-col justify-center items-center py-12 text-gray-500">
                                            <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <p className="text-lg font-medium">No pricing plans available</p>
                                            <p className="text-sm mt-1">Please try again later</p>
                                        </div>
                                    ) : (
                                        <div className="grid max-[600px]:grid-cols-1 min-[769px]:max-[980px]:grid-cols-1 max-[1600px]:grid-cols-2 min-[1601px]:grid-cols-4 gap-6">
                                            {pricingPlans.map((plan) => (
                                                <div
                                                    key={plan.id}
                                                    onClick={() => setSelectedPlan(plan.id)}
                                                    className={`relative rounded-xl border-2 p-6 cursor-pointer transition-all ${selectedPlan === plan.id
                                                        ? 'border-blue-500 bg-blue-50'
                                                        : plan.popular
                                                            ? 'border-pink-500/60'
                                                            : 'border-gray-200 hover:border-blue-300 hover:shadow-md'
                                                        }`}
                                                >
                                                    {plan.popular && (
                                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                                            <span className={`${selectedPlan === plan.id ? 'bg-gradient-to-r from-blue-600 to-blue-700' : 'bg-gradient-to-r from-pink-500 to-purple-600'} text-white px-3 py-1 rounded-full text-xs font-semibold`}>
                                                                Most Popular
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className="text-center mb-4">
                                                        <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                                                        <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                                                    </div>
                                                    <div className="text-center mb-6">
                                                        <span className="text-4xl font-bold text-gray-900">
                                                            {plan.payAsYouGo
                                                                ? 'Pay as you go'
                                                                : plan.monthlyPrice === 0
                                                                    ? 'FREE'
                                                                    : `$${plan.monthlyPrice}`}
                                                        </span>
                                                        <span className="text-gray-500">
                                                            {!plan.payAsYouGo && plan.monthlyPrice > 0 ? '/month' : ''}
                                                        </span>
                                                    </div>
                                                    <ul className="space-y-3">
                                                        {plan.features.map((feature) => (
                                                            <li key={feature.id} className="flex items-start text-sm">
                                                                <svg className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                                <div className="text-gray-700 flex-1">
                                                                    <div>{feature.name}</div>
                                                                    {plan.payAsYouGo && feature.price > 0 && (
                                                                        <div className="text-xs text-gray-500 mt-0.5">
                                                                            ${feature.price} per {feature.unit}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                            <button
                                type="button"
                                onClick={currentStep === 1 ? () => router.back() : goToPreviousStep}
                                className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                            >
                                {currentStep === 1 ? 'Cancel' : 'Back'}
                            </button>
                            <div className="flex gap-2">
                                {steps.map((step) => (
                                    <div
                                        key={step.number}
                                        className={`h-2 rounded-full transition-all ${currentStep >= step.number ? 'w-8 bg-blue-600' : 'w-2 bg-gray-300'
                                            }`}
                                    />
                                ))}
                            </div>
                            <button
                                type="submit"
                                disabled={(currentStep === 2 && !selectedPlan) || uploadingLogo}
                                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all font-medium shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {uploadingLogo ? (
                                    <span className="flex items-center gap-2">
                                        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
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