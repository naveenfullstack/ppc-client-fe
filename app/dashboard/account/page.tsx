"use client";

import { isAuthenticated, getUser, getAuthToken, setUser as updateLocalUser } from "@/shared/utils/auth";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import Toast from "@/shared/components/Toast";
import { apiClient, API_ENDPOINTS, User } from "@/api";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useUserData } from "@/shared/hooks/useUserData";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import AccountSkeleton from "@/shared/components/skeletons/AccountSkeleton";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

export default function Account() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [saving, setSaving] = useState(false);
    const { data: userDataResponse, isLoading: loading, refetch: refetchUserData } = useUserData();
    const userData = userDataResponse?.user || null;
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);
    const [editMode, setEditMode] = useState<{ [key: string]: boolean }>({});
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        currentPassword: "",
        password: "",
        confirmPassword: ""
    });
    const { data: workspacesData, isLoading: workspacesLoading } = useWorkspaces();

    useEffect(() => {
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
        }
    }, [router]);

    // Update form data when userData changes
    useEffect(() => {
        if (userData) {
            setFormData({
                firstName: userData.firstName || "",
                lastName: userData.lastName || "",
                email: userData.email || "",
                currentPassword: "",
                password: "",
                confirmPassword: ""
            });
        }
    }, [userData]);

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const toggleEditMode = (field: string) => {
        setEditMode(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleSave = async (field: string) => {
        try {
            setSaving(true);

            // Validate password fields
            if (field === 'password') {
                if (formData.password !== formData.confirmPassword) {
                    setToast({ message: "Passwords do not match", type: "error" });
                    setSaving(false);
                    return;
                }
                if (formData.password.length < 6) {
                    setToast({ message: "Password must be at least 6 characters", type: "error" });
                    setSaving(false);
                    return;
                }
            }

            const updateData: any = {};
            if (field === 'name') {
                updateData.firstName = formData.firstName;
                updateData.lastName = formData.lastName;
            } else if (field === 'email') {
                updateData.email = formData.email;
            } else if (field === 'password') {
                updateData.password = formData.password;
                updateData.currentPassword = formData.currentPassword;
            }

            const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE, updateData, {
                headers: {
                    'Authorization': `Bearer ${getAuthToken() || ''}`
                }
            });

            updateLocalUser(response.data.user);
            await refetchUserData(); // Refetch to update React Query cache
            setEditMode(prev => ({ ...prev, [field]: false }));
            setToast({ message: "Profile updated successfully", type: "success" });

            // Clear password fields
            if (field === 'password') {
                setFormData(prev => ({ ...prev, currentPassword: "", password: "", confirmPassword: "" }));
            }
        } catch (error: any) {
            console.error("Failed to update user:", error);
            setToast({
                message: error.response?.data?.error || "Failed to update profile",
                type: "error"
            });
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = (field: string) => {
        setEditMode(prev => ({ ...prev, [field]: false }));
        // Reset form data to original values
        if (userData) {
            setFormData({
                firstName: userData.firstName || "",
                lastName: userData.lastName || "",
                email: userData.email || "",
                currentPassword: "",
                password: "",
                confirmPassword: ""
            });
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file
        const validation = validateFile(file, {
            allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
            maxSizeMB: 2
        });

        if (!validation.valid) {
            setToast({ message: validation.error || 'Invalid file', type: 'error' });
            return;
        }

        // Show preview immediately
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);

        try {
            setUploadingImage(true);
            setUploadProgress(0);

            const result = await uploadToS3(file, {
                onProgress: (progress) => setUploadProgress(progress),
                onError: (error) => {
                    console.error("Upload error:", error);
                    setToast({ message: `Failed to upload image: ${error.message}`, type: 'error' });
                },
                onSuccess: (uploadedAssetId, uploadedS3Url) => {
                    console.log("Image uploaded successfully, assetId:", uploadedAssetId);
                    console.log("S3 URL:", uploadedS3Url);
                }
            });

            if (result.success && result.assetId && result.s3Url) {
                // Update user profile with new assetId and s3Url
                const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE,
                    { assetId: result.assetId, s3Url: result.s3Url },
                    {
                        headers: {
                            'Authorization': `Bearer ${getAuthToken() || ''}`
                        }
                    }
                );

                updateLocalUser(response.data.user);
                await refetchUserData(); // Refetch to update React Query cache
                setImagePreview(null); // Clear preview after successful upload
                setToast({ message: 'Profile picture updated successfully', type: 'success' });
            } else {
                setImagePreview(null);
                setToast({ message: `Failed to upload image: ${result.error}`, type: 'error' });
            }
        } catch (error: any) {
            console.error("Failed to upload image:", error);
            setImagePreview(null);
            setToast({ message: `Failed to update profile picture: ${error.message}`, type: 'error' });
        } finally {
            setUploadingImage(false);
            setUploadProgress(0);
            // Reset file input
            e.target.value = '';
        }
    };

    // Get profile image URL with priority: preview > s3Url > profileImage > fallback
    const getProfileImageUrl = () => {
        if (imagePreview) return imagePreview;
        if (userData?.s3Url) return userData.s3Url;
        if (userData?.profileImage) return userData.profileImage;
        return `https://ui-avatars.com/api/?name=${encodeURIComponent(`${userData?.firstName || ''} ${userData?.lastName || ''}`)}&background=182E91&color=fff&size=128`;
    };

    const handleDeleteAccount = () => {
        // Check if user is Super Admin of any workspace
        const superAdminWorkspaces = workspacesData?.workspaces?.filter(
            (workspace: any) => workspace.superAdmins?.some((admin: any) => admin.userId === userData?.userId || admin.userId === userData?._id)
        ) || [];

        if (superAdminWorkspaces.length > 0) {
            setShowDeleteModal(true);
        } else {
            // Proceed with account deletion
            confirmDeleteAccount();
        }
    };

    const confirmDeleteAccount = async () => {
        try {
            // Add your delete account API call here
            setToast({ message: "Account deleted successfully", type: "success" });
            // Redirect to login or home page
            router.push("/auth");
        } catch (error: any) {
            console.error("Failed to delete account:", error);
            setToast({ message: "Failed to delete account", type: "error" });
        }
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    return (
        <ProtectedRoute>
            <div className="flex min-h-screen text-black bg-gray-50">
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}

                {/* Delete Account Modal */}
                {showDeleteModal && (
                    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-4">
                        <div className="bg-white border border-gray-200 rounded-lg max-w-md w-full p-6 space-y-4">
                            <h3 className="text-lg font-semibold text-gray-900">Can't Delete Account</h3>
                            <div className="space-y-3">
                                <p className="text-sm text-gray-600">
                                    You are currently a Super Admin of the following workspace(s). Before deleting your account, you must:
                                </p>
                                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                                    <li>Assign Super Admin role to another member, or</li>
                                    <li>Leave the workspace</li>
                                </ul>
                                <div className="bg-gray-50 rounded-lg p-3 space-y-2 mt-3">
                                    <p className="text-xs font-medium text-gray-700">Workspaces where you are Super Admin:</p>
                                    {workspacesData?.workspaces
                                        ?.filter((workspace: any) => workspace.superAdmins?.some((admin: any) => admin.userId === userData?.userId || admin.userId === userData?._id))
                                        .map((workspace: any) => (
                                            <div key={workspace.workspaceId} className="flex items-center gap-2 text-sm text-gray-900">
                                                <div className="w-6 h-6 rounded bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                                    {workspace.s3Url ? (
                                                        <img
                                                            src={workspace.s3Url}
                                                            alt={workspace.companyName}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-600 font-semibold text-xs">
                                                            {workspace.companyName?.charAt(0).toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="capitalize">{workspace.companyName}</span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button
                                    onClick={() => setShowDeleteModal(false)}
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium"
                                >
                                    Got it
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>

                <div className="w-full">
                    <DefaultHeader />

                    <div className="max-[769px]:p-4 p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">
                        {/* Header */}
                        <div className="space-y-2">
                            <h1 className="font-bold text-2xl text-gray-900">My Profile</h1>
                        </div>

                        {loading ? (
                            <AccountSkeleton />
                        ) : (
                            <div className="space-y-6 max-w-4xl">
                                {/* Profile Picture */}
                                <div className="bg-white rounded-lg border border-gray-200 p-6">
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <img
                                                src={getProfileImageUrl()}
                                                alt="Profile"
                                                className="w-16 h-16 rounded-full object-cover"
                                            />
                                            {uploadingImage && (
                                                <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex flex-col items-center justify-center">
                                                    <div className="w-12 h-12 relative">
                                                        <svg className="w-12 h-12 transform -rotate-90">
                                                            <circle
                                                                cx="24"
                                                                cy="24"
                                                                r="20"
                                                                stroke="rgba(255,255,255,0.2)"
                                                                strokeWidth="3"
                                                                fill="none"
                                                            />
                                                            <circle
                                                                cx="24"
                                                                cy="24"
                                                                r="20"
                                                                stroke="white"
                                                                strokeWidth="3"
                                                                fill="none"
                                                                strokeDasharray={`${2 * Math.PI * 20}`}
                                                                strokeDashoffset={`${2 * Math.PI * 20 * (1 - uploadProgress / 100)}`}
                                                                className="transition-all duration-300"
                                                            />
                                                        </svg>
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className="text-white text-xs font-bold">{uploadProgress}%</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-3">
                                            <input
                                                type="file"
                                                id="profileImage"
                                                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                                onChange={handleImageUpload}
                                                className="hidden"
                                                disabled={uploadingImage}
                                            />
                                            <label
                                                htmlFor="profileImage"
                                                className={`px-4 py-2 bg-primary text-white text-sm rounded hover:opacity-95 transition-opacity flex items-center gap-2 cursor-pointer ${uploadingImage ? 'opacity-50 cursor-not-allowed' : ''
                                                    }`}
                                            >
                                                {uploadingImage ? (
                                                    <>
                                                        <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                                        Uploading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <span>+</span>
                                                        Change Image
                                                    </>
                                                )}
                                            </label>
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-3">We support PNG, JPEGs and GIFs under 2MB</p>
                                </div>

                                {/* First Name & Last Name */}
                                <div className="bg-white rounded-lg border border-gray-200 p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <label className="text-sm font-medium text-gray-700">Name</label>
                                        {!editMode.name && (
                                            <button
                                                onClick={() => toggleEditMode('name')}
                                                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                            >
                                                Change name
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">First Name</label>
                                            <input
                                                type="text"
                                                value={formData.firstName}
                                                onChange={(e) => handleInputChange('firstName', e.target.value)}
                                                disabled={!editMode.name}
                                                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Last Name</label>
                                            <input
                                                type="text"
                                                value={formData.lastName}
                                                onChange={(e) => handleInputChange('lastName', e.target.value)}
                                                disabled={!editMode.name}
                                                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                            />
                                        </div>
                                    </div>
                                    {editMode.name && (
                                        <div className="flex gap-2 mt-4">
                                            <button
                                                onClick={() => handleSave('name')}
                                                disabled={saving}
                                                className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                                            >
                                                {saving ? <AiOutlineLoading3Quarters className="animate-spin" /> : null}
                                                Save
                                            </button>
                                            <button
                                                onClick={() => handleCancel('name')}
                                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Account Security Section */}
                                <div className="bg-white rounded-lg border border-gray-200">
                                    <div className="p-6 border-b border-gray-200">
                                        <h3 className="text-base font-semibold text-gray-900">Account Security</h3>
                                    </div>

                                    <div className="p-6 space-y-6">
                                        {/* Email Section */}
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <label className="text-sm font-medium text-gray-700">Email</label>
                                                {!editMode.email && (
                                                    <button
                                                        onClick={() => toggleEditMode('email')}
                                                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                                    >
                                                        Change email
                                                    </button>
                                                )}
                                            </div>

                                            {editMode.email ? (
                                                <div className="space-y-3">
                                                    <input
                                                        type="email"
                                                        value={formData.email}
                                                        onChange={(e) => handleInputChange('email', e.target.value)}
                                                        placeholder="Email Address"
                                                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                    />
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => handleSave('email')}
                                                            disabled={saving}
                                                            className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                                                        >
                                                            {saving ? <AiOutlineLoading3Quarters className="animate-spin" /> : null}
                                                            Save
                                                        </button>
                                                        <button
                                                            onClick={() => handleCancel('email')}
                                                            className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="px-3 py-2 bg-gray-50 rounded border border-gray-200">
                                                    <p className="text-gray-900 text-sm">{userData?.email}</p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Password Section */}
                                        {userData?.authProvider === 'google' || userData?.isGoogleAuth ? (
                                            <div className="space-y-3">
                                                <label className="text-sm font-medium text-gray-700">Password</label>
                                                <div className="mt-2 px-4 py-3 bg-blue-50 rounded-lg border border-blue-200">
                                                    <p className="text-sm text-blue-800">
                                                        <span className="font-medium">Google Authenticated Account</span>
                                                        <br />
                                                        Your account is managed through Google. Password management should be done through your Google account settings.
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <label className="text-sm font-medium text-gray-700">Password</label>
                                                    {!editMode.password && (
                                                        <button
                                                            onClick={() => toggleEditMode('password')}
                                                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                                        >
                                                            Change password
                                                        </button>
                                                    )}
                                                </div>

                                                {editMode.password ? (
                                                    <div className="space-y-3">
                                                        <input
                                                            type="password"
                                                            value={formData.currentPassword}
                                                            onChange={(e) => handleInputChange('currentPassword', e.target.value)}
                                                            placeholder="Current Password"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                        />
                                                        <input
                                                            type="password"
                                                            value={formData.password}
                                                            onChange={(e) => handleInputChange('password', e.target.value)}
                                                            placeholder="New Password"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                        />
                                                        <input
                                                            type="password"
                                                            value={formData.confirmPassword}
                                                            onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                                                            placeholder="Confirm New Password"
                                                            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                                                        />
                                                        <div className="flex gap-2">
                                                            <button
                                                                onClick={() => handleSave('password')}
                                                                disabled={saving}
                                                                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                                                            >
                                                                {saving ? <AiOutlineLoading3Quarters className="animate-spin" /> : null}
                                                                Update Password
                                                            </button>
                                                            <button
                                                                onClick={() => handleCancel('password')}
                                                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition-colors text-sm font-medium"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="px-3 py-2 bg-gray-50 rounded border border-gray-200">
                                                        <p className="text-gray-900 text-sm">••••••••</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* 2-Step Verifications */}
                                        <div className="space-y-2 pt-4 border-t border-gray-200">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <h4 className="text-sm font-medium text-gray-900">2-Step Verifications</h4>
                                                    <p className="text-xs text-gray-500 mt-1">Add an additional layer of security to your account during login.</p>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input type="checkbox" className="sr-only peer" />
                                                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                                </label>
                                            </div>
                                        </div>

                                        {/* Log out of all devices */}
                                        <div className="space-y-2 pt-4 border-t border-gray-200">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <h4 className="text-sm font-medium text-gray-900">Log out of all devices</h4>
                                                    <p className="text-xs text-gray-500 mt-1">Log out of all other active sessions on other devices besides this one.</p>
                                                </div>
                                                <button className="ml-4 px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors whitespace-nowrap">
                                                    Log out
                                                </button>
                                            </div>
                                        </div>

                                        {/* Delete my account */}
                                        <div className="space-y-2 pt-4 border-t border-gray-200">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <h4 className="text-sm font-medium text-gray-900">Delete my account</h4>
                                                    <p className="text-xs text-gray-500 mt-1">Permanently delete the account and remove access from all workspaces.</p>
                                                </div>
                                                <button
                                                    onClick={handleDeleteAccount}
                                                    className="ml-4 px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors whitespace-nowrap"
                                                >
                                                    Delete Account
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Workspaces Section */}
                                <div className="bg-white rounded-lg border border-gray-200">
                                    <div className="p-6 border-b border-gray-200">
                                        <h3 className="text-base font-semibold text-gray-900">Workspaces</h3>
                                    </div>

                                    <div className="p-6">
                                        {workspacesLoading ? (
                                            <div className="flex justify-center py-8">
                                                <AiOutlineLoading3Quarters className="animate-spin h-6 w-6 text-blue-600" />
                                            </div>
                                        ) : workspacesData?.workspaces && workspacesData.workspaces.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {workspacesData.workspaces.map((workspace: any) => {
                                                    const isSuperAdmin = workspace.superAdmins?.some((admin: any) => admin.userId === userData?.userId || admin.userId === userData?._id);
                                                    return (
                                                        <div key={workspace.workspaceId} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-10 h-10 rounded bg-gray-200 flex items-center justify-center overflow-hidden">
                                                                    {workspace.s3Url ? (
                                                                        <img
                                                                            src={workspace.s3Url}
                                                                            alt={workspace.companyName}
                                                                            className="w-full h-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        <span className="text-gray-600 font-semibold text-sm">
                                                                            {workspace.companyName?.charAt(0).toUpperCase()}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-medium text-gray-900 capitalize">
                                                                        {workspace.companyName}
                                                                    </p>
                                                                    {workspace.industry && (
                                                                        <p className="text-xs text-gray-500">
                                                                            {workspace.industry}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {isSuperAdmin ? (
                                                                <span className="px-2 py-0.5 text-xs font-semibold text-blue-600 bg-blue-100 rounded">
                                                                    Super Admin
                                                                </span>
                                                            ) : (
                                                                <button className="px-3 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 border border-red-600 hover:border-red-700 rounded transition-colors">
                                                                    Leave
                                                                </button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-gray-500 text-center py-8">No workspaces found</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}