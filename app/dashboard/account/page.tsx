"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import { getAuthToken, setUser as updateLocalUser } from "@/shared/utils/auth";
import { useEffect, useState } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useToast } from "@/shared/components/alerts";
import { apiClient, API_ENDPOINTS, User } from "@/shared/config/api";
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useWorkspaces } from "@/shared/hooks/useWorkspaces";
import { useUserData } from "@/shared/hooks/useUserData";
import { uploadToS3, validateFile } from "@/shared/utils/s3Upload";
import AccountSkeleton from "@/shared/components/skeletons/AccountSkeleton";
import ProtectedRoute from "@/shared/components/ProtectedRoute";
import OTPModal from '@/shared/components/popups/OTPModal';
import CountrySelector from "@/shared/components/CountrySelector";
import countries from "@/shared/json/countries.json";

export default function Account() {
    const [saving, setSaving] = useState(false);
    const { data: userDataResponse, isLoading: loading, refetch: refetchUserData } = useUserData();
    const userData = userDataResponse?.user || null;
    const toast = useToast();
    const [editMode, setEditMode] = useState<{ [key: string]: boolean }>({});
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        currentPassword: "",
        password: "",
        confirmPassword: "",
        addressLine1: "",
        addressLine2: "",
        contactNumber: "",
        city: "",
        country: "",
        zipCode: ""
    });
    const [twoStepEnabled, setTwoStepEnabled] = useState(false);
    const [showOTPModal, setShowOTPModal] = useState(false);
    const [pendingTwoStepState, setPendingTwoStepState] = useState<boolean | null>(null);
    const [verifyToken, setVerifyToken] = useState<string | null>(null);
    const [countryCode, setCountryCode] = useState<string>("");
    const [phoneCountryCode, setPhoneCountryCode] = useState<string>("");
    const { data: workspacesData, isLoading: workspacesLoading } = useWorkspaces();

    // Update form data when userData changes
    useEffect(() => {
        if (userData) {
            // Parse address into line 1 and line 2 (split by newline or comma)
            const addressParts = (userData.address || "").split(/\n|,\s*/);
            const addressLine1 = addressParts[0] || "";
            const addressLine2 = addressParts.slice(1).join(", ").trim() || "";

            // Parse contact number to extract country code and phone number
            let parsedPhoneNumber = userData.contactNumber || "";
            let detectedPhoneCountryCode = "";

            if (parsedPhoneNumber) {
                // Try to match country code from the beginning of the phone number
                // Sort countries by phone code length (longest first) to match most specific code
                const sortedCountries = [...countries].sort((a: any, b: any) =>
                    (b.phone?.length || 0) - (a.phone?.length || 0)
                );

                for (const country of sortedCountries) {
                    const phoneCode = country.phone || "";
                    if (phoneCode && parsedPhoneNumber.startsWith(phoneCode)) {
                        detectedPhoneCountryCode = country.code;
                        parsedPhoneNumber = parsedPhoneNumber.substring(phoneCode.length);
                        break;
                    }
                }
            }

            setFormData({
                firstName: userData.firstName || "",
                lastName: userData.lastName || "",
                email: userData.email || "",
                currentPassword: "",
                password: "",
                confirmPassword: "",
                addressLine1,
                addressLine2,
                contactNumber: parsedPhoneNumber,
                city: userData.city || "",
                country: userData.country || "",
                zipCode: userData.zipCode || ""
            });
            setTwoStepEnabled(userData.twoStepEnabled || false);

            // Set phone country code from parsed number
            if (detectedPhoneCountryCode) {
                setPhoneCountryCode(detectedPhoneCountryCode);
            }

            // Set country code from saved country
            if (userData.country) {
                const savedCountry = countries.find((c: any) => c.code === userData.country || c.label === userData.country);
                if (savedCountry) {
                    setCountryCode(savedCountry.code);
                }
            }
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
                    toast.error('Passwords mismatch', {
                        description: 'Please make sure both passwords match.'
                    });
                    setSaving(false);
                    return;
                }
                if (formData.password.length < 6) {
                    toast.error('Password too short', {
                        description: 'Password must be at least 6 characters.'
                    });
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
            } else if (field === 'contact') {
                // Validate: if phone number is entered, country code is required
                if (formData.contactNumber.trim() && !phoneCountryCode) {
                    toast.error('Country code required', {
                        description: 'Please select a country code for your phone number.'
                    });
                    setSaving(false);
                    return;
                }
                // Combine address lines into single address field
                const combinedAddress = [formData.addressLine1, formData.addressLine2]
                    .filter(line => line.trim())
                    .join(", ");
                updateData.address = combinedAddress;
                // Combine country code with phone number
                const selectedPhoneCountry = countries.find((c: any) => c.code === phoneCountryCode);
                const phoneCode = selectedPhoneCountry?.phone || "";
                updateData.contactNumber = formData.contactNumber.trim()
                    ? `${phoneCode}${formData.contactNumber}`
                    : "";
                updateData.city = formData.city;
                updateData.country = formData.country;
                updateData.zipCode = formData.zipCode;
            }

            const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE, updateData, {
                headers: {
                    'Authorization': `Bearer ${getAuthToken() || ''}`
                }
            });

            updateLocalUser(response.data.user);
            await refetchUserData(); // Refetch to update React Query cache
            setEditMode(prev => ({ ...prev, [field]: false }));
            toast.success('Profile updated!', {
                description: 'Your changes have been saved.'
            });

            // Clear password fields
            if (field === 'password') {
                setFormData(prev => ({ ...prev, currentPassword: "", password: "", confirmPassword: "" }));
            }
        } catch (error: any) {
            console.error("Failed to update user:", error);
            toast.error('Update failed', {
                description: error.response?.data?.error || 'Failed to update profile.'
            });
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = (field: string) => {
        setEditMode(prev => ({ ...prev, [field]: false }));
        // Reset form data to original values
        if (userData) {
            // Parse address into line 1 and line 2
            const addressParts = (userData.address || "").split(/\n|,\s*/);
            const addressLine1 = addressParts[0] || "";
            const addressLine2 = addressParts.slice(1).join(", ").trim() || "";

            // Parse contact number to extract country code and phone number
            let parsedPhoneNumber = userData.contactNumber || "";
            let detectedPhoneCountryCode = "";

            if (parsedPhoneNumber) {
                const sortedCountries = [...countries].sort((a: any, b: any) =>
                    (b.phone?.length || 0) - (a.phone?.length || 0)
                );

                for (const country of sortedCountries) {
                    const phoneCode = country.phone || "";
                    if (phoneCode && parsedPhoneNumber.startsWith(phoneCode)) {
                        detectedPhoneCountryCode = country.code;
                        parsedPhoneNumber = parsedPhoneNumber.substring(phoneCode.length);
                        break;
                    }
                }
            }

            setFormData({
                firstName: userData.firstName || "",
                lastName: userData.lastName || "",
                email: userData.email || "",
                currentPassword: "",
                password: "",
                confirmPassword: "",
                addressLine1,
                addressLine2,
                contactNumber: parsedPhoneNumber,
                city: userData.city || "",
                country: userData.country || "",
                zipCode: userData.zipCode || ""
            });

            // Reset phone country code
            if (detectedPhoneCountryCode) {
                setPhoneCountryCode(detectedPhoneCountryCode);
            }
        }
    };

    const handleTwoStepToggle = async (checked: boolean) => {
        // If disabling 2FA, require OTP verification
        if (!checked && twoStepEnabled) {
            setPendingTwoStepState(checked);

            // Send OTP to user's email automatically
            try {
                await apiClient.post(API_ENDPOINTS.LOGGED_SEND_OTP, {}, {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                });
                setShowOTPModal(true);
                toast.info('OTP sent', {
                    description: 'Check your email for the verification code.'
                });
            } catch (error: any) {
                console.error("Failed to send OTP:", error);
                toast.error('Failed to send OTP', {
                    description: error.response?.data?.error || 'Please try again.'
                });
            }
            return;
        }

        // If enabling, no OTP needed
        try {
            setSaving(true);
            setTwoStepEnabled(checked);

            const response = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE,
                { twoStepEnabled: checked },
                {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                }
            );

            updateLocalUser(response.data.user);
            await refetchUserData();
            toast.success('Security updated!', {
                description: `2-Step Verification ${checked ? 'enabled' : 'disabled'}.`
            });
        } catch (error: any) {
            console.error("Failed to update 2-Step Verification:", error);
            // Revert the toggle state on error
            setTwoStepEnabled(!checked);
            toast.error('Update failed', {
                description: error.response?.data?.error || 'Failed to update 2-Step Verification.'
            });
        } finally {
            setSaving(false);
        }
    };

    const handleOTPVerify = async (otp: string) => {
        try {
            // Step 1: Verify OTP and get verifyToken
            const verifyResponse = await apiClient.post(API_ENDPOINTS.LOGGED_VERIFY_OTP,
                { otp },
                {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                }
            );

            const token = verifyResponse.data.token;
            setVerifyToken(token);

            // Step 2: Update user with twoStepEnabled: false and verifyToken
            const updateResponse = await apiClient.put(API_ENDPOINTS.USER_DATA_UPDATE,
                {
                    twoStepEnabled: pendingTwoStepState,
                    verifyToken: token
                },
                {
                    headers: {
                        'Authorization': `Bearer ${getAuthToken() || ''}`
                    }
                }
            );

            updateLocalUser(updateResponse.data.user);
            await refetchUserData();
            setTwoStepEnabled(pendingTwoStepState || false);
            setShowOTPModal(false);
            setPendingTwoStepState(null);
            setVerifyToken(null);
            toast.success('2-Step disabled', {
                description: '2-Step Verification has been turned off.'
            });
        } catch (error: any) {
            console.error("Failed to verify OTP:", error);
            toast.error('Verification failed', {
                description: error.response?.data?.error || 'Invalid OTP. Please try again.'
            });
            throw error; // Re-throw to keep modal open
        }
    };

    const handleOTPResend = async () => {
        try {
            await apiClient.post(API_ENDPOINTS.LOGGED_SEND_OTP, {}, {
                headers: {
                    'Authorization': `Bearer ${getAuthToken() || ''}`
                }
            });
            toast.success('OTP resent', {
                description: 'Check your email for the new code.'
            });
        } catch (error: any) {
            console.error("Failed to resend OTP:", error);
            toast.error('Resend failed', {
                description: error.response?.data?.error || 'Please try again.'
            });
            throw error;
        }
    };

    const handleOTPModalClose = () => {
        setShowOTPModal(false);
        setPendingTwoStepState(null);
        setVerifyToken(null);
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
            toast.error('Invalid file', {
                description: validation.error || 'Please select a valid image.'
            });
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
                    toast.error('Upload failed', {
                        description: error.message
                    });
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
                toast.success('Picture updated!', {
                    description: 'Your profile picture has been saved.'
                });
            } else {
                setImagePreview(null);
                toast.error('Upload failed', {
                    description: result.error || 'Please try again.'
                });
            }
        } catch (error: any) {
            console.error("Failed to upload image:", error);
            setImagePreview(null);
            toast.error('Upload failed', {
                description: error.message || 'Please try again.'
            });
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

    return (
        <ProtectedRoute>
            <DashboardLayout className="max-[769px]:p-4 p-8 space-y-6">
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
                                        className="mt-2 w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">Last Name</label>
                                    <input
                                        type="text"
                                        value={formData.lastName}
                                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                                        disabled={!editMode.name}
                                        className="mt-2 w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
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

                        {/* Contact Information Section */}
                        <div className="bg-white rounded-lg border border-gray-200 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <label className="text-sm font-medium text-gray-700">Contact Information</label>
                                {!editMode.contact && (
                                    <button
                                        onClick={() => toggleEditMode('contact')}
                                        className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                                    >
                                        Edit contact info
                                    </button>
                                )}
                            </div>
                            <div className="space-y-4">
                                {/* Contact Number with Country Code */}
                                <div>
                                    <label className="text-sm font-medium text-gray-700 mb-2 block">Contact Number</label>
                                    <div className={`flex w-full rounded border ${editMode.contact ? 'focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent' : ''} ${!editMode.contact ? 'border-gray-300' : 'border-gray-300'}`}>
                                        <div className="w-32 flex-shrink-0">
                                            <CountrySelector
                                                value={phoneCountryCode}
                                                onChange={(country) => {
                                                    setPhoneCountryCode(country.code);
                                                }}
                                                placeholder="Code"
                                                showPhoneCode={true}
                                                compact={true}
                                                disabled={!editMode.contact}
                                            />
                                        </div>
                                        <input
                                            type="tel"
                                            value={formData.contactNumber}
                                            onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                                            disabled={!editMode.contact}
                                            placeholder="Enter phone number"
                                            className="flex-1 text-black px-3 py-2 border-0 border-l border-gray-300 rounded-r focus:outline-none focus:ring-0 text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                {/* Address Line 1 & Address Line 2 */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">Address Line 1</label>
                                        <input
                                            type="text"
                                            value={formData.addressLine1}
                                            onChange={(e) => handleInputChange('addressLine1', e.target.value)}
                                            disabled={!editMode.contact}
                                            placeholder="Street address, P.O. box"
                                            className="w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">Address Line 2</label>
                                        <input
                                            type="text"
                                            value={formData.addressLine2}
                                            onChange={(e) => handleInputChange('addressLine2', e.target.value)}
                                            disabled={!editMode.contact}
                                            placeholder="Apartment, suite, unit, building, floor, etc."
                                            className="w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                {/* City, Country, Zip Code Row */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">City</label>
                                        <input
                                            type="text"
                                            value={formData.city}
                                            onChange={(e) => handleInputChange('city', e.target.value)}
                                            disabled={!editMode.contact}
                                            placeholder="Enter city"
                                            className="w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">Country</label>
                                        <CountrySelector
                                            value={countryCode}
                                            onChange={(country) => {
                                                setCountryCode(country.code);
                                                handleInputChange('country', country.label);
                                            }}
                                            placeholder="Select country"
                                            showPhoneCode={false}
                                            disabled={!editMode.contact}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 mb-2 block">Zip Code</label>
                                        <input
                                            type="text"
                                            value={formData.zipCode}
                                            onChange={(e) => handleInputChange('zipCode', e.target.value)}
                                            disabled={!editMode.contact}
                                            placeholder="Enter zip code"
                                            className="w-full text-black px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:bg-gray-50 disabled:cursor-not-allowed"
                                        />
                                    </div>
                                </div>
                            </div>
                            {editMode.contact && (
                                <div className="flex gap-2 mt-4">
                                    <button
                                        onClick={() => handleSave('contact')}
                                        disabled={saving}
                                        className="px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50"
                                    >
                                        {saving ? <AiOutlineLoading3Quarters className="animate-spin" /> : null}
                                        Save
                                    </button>
                                    <button
                                        onClick={() => handleCancel('contact')}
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
                                    <label className="text-sm font-medium text-gray-700">Email</label>
                                    <div className="px-3 py-2 bg-gray-50 rounded border border-gray-200">
                                        <p className="text-gray-900 text-sm">{userData?.email}</p>
                                    </div>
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
                                            <input
                                                type="checkbox"
                                                className="sr-only peer"
                                                checked={twoStepEnabled}
                                                onChange={(e) => handleTwoStepToggle(e.target.checked)}
                                                disabled={saving}
                                            />
                                            <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 peer-disabled:opacity-50 peer-disabled:cursor-not-allowed"></div>
                                        </label>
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

                <OTPModal
                    isOpen={showOTPModal}
                    onClose={handleOTPModalClose}
                    onVerify={handleOTPVerify}
                    onResend={handleOTPResend}
                />
            </DashboardLayout>
        </ProtectedRoute>
    );
}