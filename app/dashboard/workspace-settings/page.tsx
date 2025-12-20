"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useBilling } from "@/shared/hooks/useBilling";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import { apiClient, API_ENDPOINTS } from "@/api";
import { getAuthToken } from "@/shared/utils/auth";
import Cookies from "js-cookie";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import WorkspaceSettingsSkeleton from "@/shared/components/skeletons/WorkspaceSettingsSkeleton";

export default function WorkspaceSettings() {
    const router = useRouter();
    const { data: workspacesData, refetch } = useWorkspaces();
    const { data: billingData } = useBilling();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [selectedWorkspace, setSelectedWorkspace] = useState<any>(null);
    const [companyName, setCompanyName] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    // Get current plan details
    const currentPlan = billingData?.billing?.plans?.find(
        plan => plan.id === selectedWorkspace?.planID
    );

    // Load selected workspace from cookie
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved && workspacesData?.workspaces) {
            try {
                const workspaceData = JSON.parse(saved);
                const workspace = workspacesData.workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
                if (workspace) {
                    setSelectedWorkspace(workspace);
                    setCompanyName(workspace.companyName);
                }
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
            }
        }
    }, [workspacesData]);

    const handleImageClick = () => {
        fileInputRef.current?.click();
    };

    const deleteOldImageFromS3 = async (assetId: string) => {
        try {
            const bucketName = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}-${process.env.NEXT_PUBLIC_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;
            const fileExtension = selectedWorkspace.s3Url?.split('.').pop()?.split('?')[0] || 'png';
            const fileName = `assets/${assetId}.${fileExtension}`;

            const s3Client = new S3Client({
                region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1',
                credentials: {
                    accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                    secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
                }
            });

            await s3Client.send(new DeleteObjectCommand({
                Bucket: bucketName,
                Key: fileName
            }));

            console.log('Old image deleted from S3:', fileName);
        } catch (error) {
            console.error('Error deleting old image from S3:', error);
        }
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const validation = validateFile(file, {
            allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'],
            maxSizeMB: 2
        });

        if (!validation.valid) {
            setMessage({ type: 'error', text: validation.error || 'Invalid file' });
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        setMessage(null);

        try {
            // Delete old image if exists
            if (selectedWorkspace?.assetId) {
                await deleteOldImageFromS3(selectedWorkspace.assetId);
            }

            // Upload new image
            const result = await uploadToS3(file, {
                onProgress: (progress) => setUploadProgress(progress),
                onSuccess: async (assetId, s3Url) => {
                    // Update workspace with new assetId and s3Url
                    const token = getAuthToken();
                    const response = await apiClient.put(
                        API_ENDPOINTS.WORKSPACE_UPDATE(selectedWorkspace.workspaceId),
                        { assetId, s3Url },
                        {
                            headers: {
                                'Authorization': `Bearer ${token}`
                            }
                        }
                    );

                    if (response.data.workspace) {
                        setMessage({ type: 'success', text: 'Workspace image updated successfully!' });

                        // Update cookie with new data
                        Cookies.set('pepcut_selected_workspace', JSON.stringify({
                            workspaceId: response.data.workspace.workspaceId,
                            companyName: response.data.workspace.companyName,
                            s3Url: response.data.workspace.s3Url,
                            billingID: response.data.workspace.billingID,
                            planID: response.data.workspace.planID
                        }), {
                            expires: 365,
                            secure: process.env.NODE_ENV === 'production',
                            sameSite: 'lax',
                            path: '/'
                        });

                        // Refetch workspaces to update UI
                        await refetch();

                        setTimeout(() => setMessage(null), 3000);
                    }
                },
                onError: (error) => {
                    setMessage({ type: 'error', text: `Upload failed: ${error.message}` });
                }
            });

            if (!result.success) {
                setMessage({ type: 'error', text: result.error || 'Upload failed' });
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Failed to update workspace image' });
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
        }
    };

    const handleSaveChanges = async () => {
        if (!selectedWorkspace) return;

        setIsSaving(true);
        setMessage(null);

        try {
            const token = getAuthToken();
            const response = await apiClient.put(
                API_ENDPOINTS.WORKSPACE_UPDATE(selectedWorkspace.workspaceId),
                { companyName },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (response.data.workspace) {
                setMessage({ type: 'success', text: 'Workspace updated successfully!' });

                // Update cookie
                Cookies.set('pepcut_selected_workspace', JSON.stringify({
                    workspaceId: response.data.workspace.workspaceId,
                    companyName: response.data.workspace.companyName,
                    s3Url: response.data.workspace.s3Url,
                    billingID: response.data.workspace.billingID,
                    planID: response.data.workspace.planID
                }), {
                    expires: 365,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax',
                    path: '/'
                });

                await refetch();
                setTimeout(() => setMessage(null), 3000);
            }
        } catch (error: any) {
            setMessage({ type: 'error', text: error.response?.data?.error || 'Failed to update workspace' });
        } finally {
            setIsSaving(false);
        }
    };

    if (!selectedWorkspace) {
        return (
            <ProtectedRoute>
                <div className="flex min-h-screen bg-white">
                    <DefaultSideMenu />
                    <div className="w-full flex flex-col h-screen">
                        <DefaultHeader />
                        <div className="flex-1 overflow-y-auto p-6">
                            <WorkspaceSettingsSkeleton />
                        </div>
                    </div>
                </div>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute>
            <div className="flex min-h-screen bg-white">
                <DefaultSideMenu />
                <div className="w-full flex flex-col h-screen">
                    <DefaultHeader />
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="max-w-4xl space-y-6">
                            <h1 className="text-2xl font-bold text-gray-900">Workspace Settings</h1>

                            {/* Success/Error Message */}
                            {message && (
                                <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    {message.text}
                                </div>
                            )}

                            {/* Workspace Image */}
                            <div className="bg-white border border-gray-200 rounded-lg p-6">
                                <div className="flex items-start gap-6">
                                    <div className="relative">
                                        <img
                                            src={selectedWorkspace.s3Url || '/images/logo/logo.svg'}
                                            alt={selectedWorkspace.companyName}
                                            className="w-20 h-20 rounded-lg object-cover border border-gray-200"
                                        />
                                        {isUploading && (
                                            <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                                                <span className="text-white text-xs font-semibold">{uploadProgress}%</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            id="workspaceImage"
                                            accept="image/png,image/jpeg,image/jpg,image/gif"
                                            onChange={handleImageChange}
                                            className="hidden"
                                            disabled={isUploading}
                                        />
                                        <label
                                            htmlFor="workspaceImage"
                                            className={`px-4 py-2 bg-primary text-white text-sm rounded hover:opacity-95 transition-opacity inline-flex items-center gap-2 cursor-pointer ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        >
                                            <span className="text-lg leading-none">+</span>
                                            <span>{isUploading ? 'Uploading...' : 'Change Image'}</span>
                                        </label>
                                        <p className="text-xs text-gray-500 mt-2">We support PNG, JPEGs and GIFs under 2MB</p>
                                    </div>
                                </div>
                            </div>

                            {/* Workspace Details */}
                            <div className="bg-white border border-gray-200 rounded-lg p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-base font-semibold text-gray-900">Workspace Details</h2>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Company Name
                                        </label>
                                        <input
                                            type="text"
                                            value={companyName}
                                            onChange={(e) => setCompanyName(e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="Enter company name"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Workspace ID
                                        </label>
                                        <input
                                            type="text"
                                            value={selectedWorkspace.workspaceId}
                                            disabled
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Billing Information */}
                            <div className="bg-white border border-gray-200 rounded-lg p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-base font-semibold text-gray-900">Billing Information</h2>
                                    <button
                                        onClick={() => router.push('/dashboard/billing')}
                                        className="px-4 py-2 bg-primary text-white text-sm rounded hover:opacity-95 transition-opacity inline-flex items-center gap-2"
                                    >
                                        Change Plan
                                    </button>
                                </div>
                                <div className="space-y-4">
                                    {/* Current Plan */}
                                    {currentPlan && (
                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                            <div className="flex items-start justify-between mb-2">
                                                <div>
                                                    <h3 className="text-sm font-semibold text-gray-900">{currentPlan.name}</h3>
                                                    <p className="text-xs text-gray-600 mt-1">{currentPlan.description}</p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-lg font-bold text-gray-900">
                                                        {currentPlan.payAsYouGo ? 'Pay as you go' : currentPlan.monthlyPrice === 0 ? 'FREE' : `$${currentPlan.monthlyPrice}`}
                                                    </div>
                                                    {!currentPlan.payAsYouGo && currentPlan.monthlyPrice > 0 && (
                                                        <p className="text-xs text-gray-500">per month</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="mt-3 pt-3 border-t border-blue-200">
                                                <p className="text-xs font-medium text-gray-700 mb-2">Plan Features:</p>
                                                <div className="space-y-1">
                                                    {currentPlan.features.slice(0, 3).map((feature) => (
                                                        <div key={feature.id} className="flex items-center gap-2">
                                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-600"></div>
                                                            <p className="text-xs text-gray-700">{feature.name}</p>
                                                        </div>
                                                    ))}
                                                    {currentPlan.features.length > 3 && (
                                                        <p className="text-xs text-gray-500 ml-3.5">+{currentPlan.features.length - 3} more features</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Billing Details */}
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-gray-600">Next Billing Date</span>
                                            <span className="text-sm font-medium text-gray-900">
                                                {new Date(selectedWorkspace.billingDate).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Super Admins */}
                            <div className="bg-white border border-gray-200 rounded-lg p-6">
                                <h2 className="text-base font-semibold text-gray-900 mb-4">
                                    Super Admins ({selectedWorkspace.superAdmins?.length || 0})
                                </h2>
                                <div className="space-y-3">
                                    {selectedWorkspace.superAdmins?.map((admin: any, index: number) => {
                                        // Use s3Url if available, otherwise fall back to UI Avatars
                                        const getAdminImageUrl = () => {
                                            if (admin.s3Url) {
                                                return admin.s3Url;
                                            }
                                            return `https://ui-avatars.com/api/?name=${encodeURIComponent(`${admin.firstName || ''} ${admin.lastName || ''}`)}&background=182E91&color=fff&size=128`;
                                        };

                                        return (
                                            <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg transition-colors">
                                                <img
                                                    src={getAdminImageUrl()}
                                                    alt={`${admin.firstName} ${admin.lastName}`}
                                                    className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                                />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">
                                                        {admin.firstName} {admin.lastName}
                                                    </p>
                                                    <p className="text-xs text-gray-500 truncate">{admin.email}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Save Button */}
                            <div className="flex justify-end">
                                <button
                                    onClick={handleSaveChanges}
                                    disabled={isSaving || !companyName.trim()}
                                    className="bg-primary text-white px-6 py-2 rounded text-sm hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSaving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}
