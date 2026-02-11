"use client"

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated, getUser, getAuthToken, setUser } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { BILLING_IDS } from "@/shared/config/billing";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import { IoCloudUploadOutline, IoImageOutline, IoAlertCircle, IoCheckmark } from "react-icons/io5";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import DashboardLayout from '@/shared/layouts/DashboardLayout';

function CreateAWorkspaceContent() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [assetId, setAssetId] = useState("");
    const [s3Url, setS3Url] = useState("");
    const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
    const [formData, setFormData] = useState({
        companyName: ""
    });

    // Automatically use Starter plan
    const selectedPlan = BILLING_IDS.WORKSPACE.Starter;

    useEffect(() => {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
        }
    }, [router]);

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Upload logo to S3 if provided
        if (logoFile) {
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

        // Create workspace with Starter plan
        try {
            const billingId = BILLING_IDS.WORKSPACE.billingId;

            const workspaceData: any = {
                assetId: assetId,
                s3Url: s3Url,
                companyName: formData.companyName,
                billingID: billingId,
                planID: selectedPlan
            };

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
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    return (
        <>
            <DashboardLayout>
                <div className="p-6 space-y-6">
                    {/* Header Section */}
                    <div className="space-y-2">
                        <h1 className="font-bold text-2xl text-gray-900">Create A Workspace</h1>
                        <p className="text-sm text-gray-600">Set up your new workspace with company details and preferences</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
                        {/* Workspace Info */}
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

                        {/* Navigation Buttons */}
                        <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 p-4">
                            <button
                                type="button"
                                onClick={() => router.back()}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={uploadingLogo || !formData.companyName.trim()}
                                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {uploadingLogo ? (
                                    <span className="flex items-center gap-2">
                                        <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                        Uploading...
                                    </span>
                                ) : 'Create Workspace'}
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
            </DashboardLayout>
        </>
    )
}

export default function CreateAWorkspacePage() {
    return (
        <Suspense fallback={<Loader message="Loading workspace creation..." />}>
            <CreateAWorkspaceContent />
        </Suspense>
    );
}
