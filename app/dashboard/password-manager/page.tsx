"use client";

import { useState, useEffect } from "react";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import Cookies from "js-cookie";
import { FiCopy, FiCheck, FiEye, FiEyeOff, FiEdit2, FiTrash2, FiPlus, FiX } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import PasswordManagerSkeleton from "@/shared/components/skeletons/PasswordManagerSkeleton";

interface Password {
    passwordId: string;
    name: string;
    username: string;
    url: string;
    password: string;
    backupCodes: string[];
    googleAuth: boolean;
    email: string;
    notes: string;
    tags: string[];
    workspaceId: string;
    createdAt: string;
    updatedAt: string;
}

export default function PasswordManagerPage() {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedTag, setSelectedTag] = useState<string>("");
    const [selectedEmail, setSelectedEmail] = useState<string>("");
    const [showTagDropdown, setShowTagDropdown] = useState(false);
    const [showEmailDropdown, setShowEmailDropdown] = useState(false);
    const [tagSearchQuery, setTagSearchQuery] = useState("");
    const [emailSearchQuery, setEmailSearchQuery] = useState("");
    const [copiedValue, setCopiedValue] = useState<string | null>(null);
    const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
    const [showAddModal, setShowAddModal] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [isViewMode, setIsViewMode] = useState(false);
    const [editingPasswordId, setEditingPasswordId] = useState<string | null>(null);
    const [showModalPassword, setShowModalPassword] = useState(false);
    const [newBackupCode, setNewBackupCode] = useState("");
    const [newTag, setNewTag] = useState("");
    const [newPassword, setNewPassword] = useState({
        name: "",
        username: "",
        url: "",
        password: "",
        backupCodes: [] as string[],
        googleAuth: false,
        email: "",
        notes: "",
        tags: [] as string[]
    });
    const [passwords, setPasswords] = useState<Password[]>([]);
    const [isFetchingPasswords, setIsFetchingPasswords] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<{
        name?: string;
        username?: string;
        password?: string;
        email?: string;
    }>({});

    // Fetch passwords on component mount
    useEffect(() => {
        fetchPasswords();
    }, []);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.relative')) {
                setShowTagDropdown(false);
                setShowEmailDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchPasswords = async () => {
        setIsFetchingPasswords(true);
        try {
            let workspaceId = "";
            const saved = Cookies.get('pepcut_selected_workspace');
            if (saved) {
                try {
                    const workspaceData = JSON.parse(saved);
                    workspaceId = workspaceData.workspaceId;
                } catch (e) {
                    console.error('Failed to parse saved workspace:', e);
                }
            }

            if (!workspaceId) {
                console.error('No workspace selected');
                setError('No workspace selected');
                return;
            }

            const response = await apiClient.get(API_ENDPOINTS.PASSWORDS_BY_WORKSPACE_ID(workspaceId));
            if (response.data && response.data.passwords) {
                setPasswords(response.data.passwords);
                setError(null);
            }
        } catch (error: any) {
            console.error('Failed to fetch passwords:', error);
            const errorMessage = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'Failed to load passwords';
            setError(errorMessage);
        } finally {
            setIsFetchingPasswords(false);
        }
    };

    const handleCopy = async (text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedValue(text);
        setTimeout(() => setCopiedValue(null), 2000);
    };

    const togglePasswordVisibility = (passwordId: string) => {
        setVisiblePasswords(prev => {
            const newSet = new Set(prev);
            if (newSet.has(passwordId)) {
                newSet.delete(passwordId);
            } else {
                newSet.add(passwordId);
            }
            return newSet;
        });
    };

    const filteredPasswords = passwords.filter(password => {
        const matchesSearch = (password.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
            (password.username || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
            (password.url || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
            (password.email || "").toLowerCase().includes(searchQuery.toLowerCase());

        const matchesTag = !selectedTag || (password.tags && password.tags.includes(selectedTag));
        const matchesEmail = !selectedEmail || (password.email || "") === selectedEmail;

        return matchesSearch && matchesTag && matchesEmail;
    });

    // Get unique tags and emails for filters
    const allTags = Array.from(new Set(passwords.flatMap(p => p.tags || [])));
    const allEmails = Array.from(new Set(passwords.map(p => p.email).filter(Boolean)));

    const handleAddBackupCode = () => {
        if (newBackupCode.trim()) {
            setNewPassword({
                ...newPassword,
                backupCodes: [...newPassword.backupCodes, newBackupCode.trim()]
            });
            setNewBackupCode("");
        }
    };

    const handleRemoveBackupCode = (index: number) => {
        setNewPassword({
            ...newPassword,
            backupCodes: newPassword.backupCodes.filter((_, i) => i !== index)
        });
    };

    const handleAddTag = () => {
        if (newTag.trim() && !newPassword.tags.includes(newTag.trim())) {
            setNewPassword({
                ...newPassword,
                tags: [...newPassword.tags, newTag.trim()]
            });
            setNewTag("");
        }
    };

    const handleRemoveTag = (index: number) => {
        setNewPassword({
            ...newPassword,
            tags: newPassword.tags.filter((_, i) => i !== index)
        });
    };

    const handleAddPassword = async () => {
        setIsLoading(true);
        setFieldErrors({}); // Clear previous errors
        try {
            // Get workspaceId from cookie
            let workspaceId = "";
            const saved = Cookies.get('pepcut_selected_workspace');
            if (saved) {
                try {
                    const workspaceData = JSON.parse(saved);
                    workspaceId = workspaceData.workspaceId;
                } catch (e) {
                    console.error('Failed to parse saved workspace:', e);
                }
            }
            // You may want to encrypt password here if needed
            const encryptedPassword = newPassword.password; // Replace with encryption if required
            const password = {
                workspaceId,
                name: newPassword.name,
                username: newPassword.username,
                url: newPassword.url || "",
                password: encryptedPassword,
                backupCodes: newPassword.backupCodes || [],
                googleAuth: newPassword.googleAuth || false,
                email: newPassword.email,
                notes: newPassword.notes || "",
                tags: newPassword.tags || [],
            };
            if (isEditMode && editingPasswordId) {
                // Update existing password
                await apiClient.put(API_ENDPOINTS.PASSWORDS_BY_ID(editingPasswordId), password);
                // Refresh password list for updates
                await fetchPasswords();
            } else {
                // Create new password
                const response = await apiClient.post(API_ENDPOINTS.PASSWORDS, password);
                // Add newly created password to local state instead of fetching all
                if (response.data && response.data.password) {
                    setPasswords([...passwords, response.data.password]);
                }
            }

            setShowAddModal(false);
            setIsEditMode(false);
            setEditingPasswordId(null);
            setShowModalPassword(false);
            setNewBackupCode("");
            setFieldErrors({});
            setNewPassword({
                name: "",
                username: "",
                url: "",
                password: "",
                backupCodes: [],
                googleAuth: false,
                email: "",
                notes: "",
                tags: []
            });
        } catch (error: any) {
            // Handle validation errors
            if (error?.response?.status === 400) {
                const errorMessage = error?.response?.data?.message || error?.response?.data?.error;
                if (errorMessage && errorMessage.includes('required')) {
                    // Set errors for required fields
                    const errors: any = {};
                    if (!newPassword.name.trim()) errors.name = 'Name is required';
                    if (!newPassword.username.trim()) errors.username = 'Username is required';
                    if (!newPassword.password.trim()) errors.password = 'Password is required';
                    if (!newPassword.email.trim()) errors.email = 'Email is required';
                    setFieldErrors(errors);
                }
            }
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleView = (password: Password) => {
        setIsViewMode(true);
        setIsEditMode(false);
        setEditingPasswordId(password.passwordId);
        setNewPassword({
            name: password.name,
            username: password.username,
            url: password.url,
            password: password.password,
            backupCodes: password.backupCodes,
            googleAuth: password.googleAuth,
            email: password.email,
            notes: password.notes,
            tags: password.tags || []
        });
        setShowAddModal(true);
    };

    const handleEdit = (password: Password) => {
        setIsEditMode(true);
        setIsViewMode(false);
        setEditingPasswordId(password.passwordId);
        setNewPassword({
            name: password.name,
            username: password.username,
            url: password.url,
            password: password.password,
            backupCodes: password.backupCodes,
            googleAuth: password.googleAuth,
            email: password.email,
            notes: password.notes,
            tags: password.tags || []
        });
        setShowAddModal(true);
    };

    const handleDelete = async (passwordId: string) => {
        if (!confirm('Are you sure you want to delete this password?')) {
            return;
        }

        try {
            await apiClient.delete(API_ENDPOINTS.PASSWORDS_BY_ID(passwordId));
            await fetchPasswords();
        } catch (error: any) {
            console.error('Failed to delete password:', error);
            const errorMessage = error?.response?.data?.message || error?.response?.data?.error || error?.message || 'Failed to delete password';
            setError(errorMessage);
        }
    };

    if (isFetchingPasswords) {
        return (
            <DashboardLayout>
                <PasswordManagerSkeleton />
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="p-6 overflow-x-hidden">
                {/* Header */}
                <div className="mb-6 max-w-full">
                    <div className="flex items-center justify-between mb-4 gap-4">
                        <div className="min-w-0">
                            <h1 className="text-xl font-semibold text-gray-900">Password Manager</h1>
                            <p className="text-xs text-gray-500 mt-1">
                                Securely store and manage your passwords
                            </p>
                        </div>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 flex-shrink-0"
                        >
                            <FiPlus className="text-sm" />
                            Add Password
                        </button>
                    </div>

                    {/* Search and Filters */}
                    <div className="flex items-center gap-2 bg-white">
                        <div className="flex-1 relative">
                            <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search passwords..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>

                        {/* Tags Searchable Dropdown */}
                        <div className="relative min-w-[150px]">
                            <button
                                onClick={() => {
                                    setShowTagDropdown(!showTagDropdown);
                                    setShowEmailDropdown(false);
                                    setTagSearchQuery("");
                                }}
                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between"
                            >
                                <span className="truncate">{selectedTag || "All Tags"}</span>
                                <div className="flex items-center gap-1 ml-2">
                                    {selectedTag && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedTag("");
                                            }}
                                            className="text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                            <FiX className="text-sm" />
                                        </button>
                                    )}
                                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </button>
                            {showTagDropdown && (
                                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg max-h-60 overflow-hidden">
                                    <div className="p-2 border-b border-gray-200">
                                        <div className="relative">
                                            <BiSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                                            <input
                                                type="text"
                                                placeholder="Search tags..."
                                                value={tagSearchQuery}
                                                onChange={(e) => setTagSearchQuery(e.target.value)}
                                                className="w-full text-black pl-7 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        </div>
                                    </div>
                                    <div className="max-h-48 overflow-y-auto">
                                        <button
                                            onClick={() => {
                                                setSelectedTag("");
                                                setShowTagDropdown(false);
                                                setTagSearchQuery("");
                                            }}
                                            className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 ${!selectedTag ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                                        >
                                            All Tags
                                        </button>
                                        {allTags
                                            .filter(tag => tag.toLowerCase().includes(tagSearchQuery.toLowerCase()))
                                            .map(tag => (
                                                <button
                                                    key={tag}
                                                    onClick={() => {
                                                        setSelectedTag(tag);
                                                        setShowTagDropdown(false);
                                                        setTagSearchQuery("");
                                                    }}
                                                    className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 ${selectedTag === tag ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                                                >
                                                    {tag}
                                                </button>
                                            ))}
                                        {allTags.filter(tag => tag.toLowerCase().includes(tagSearchQuery.toLowerCase())).length === 0 && tagSearchQuery && (
                                            <div className="px-3 py-2 text-xs text-gray-400">No tags found</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Emails Searchable Dropdown */}
                        <div className="relative min-w-[180px]">
                            <button
                                onClick={() => {
                                    setShowEmailDropdown(!showEmailDropdown);
                                    setShowTagDropdown(false);
                                    setEmailSearchQuery("");
                                }}
                                className="w-full text-black px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between"
                            >
                                <span className="truncate">{selectedEmail || "All Emails"}</span>
                                <div className="flex items-center gap-1 ml-2">
                                    {selectedEmail && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedEmail("");
                                            }}
                                            className="text-gray-400 hover:text-gray-600 transition-colors"
                                        >
                                            <FiX className="text-sm" />
                                        </button>
                                    )}
                                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </div>
                            </button>
                            {showEmailDropdown && (
                                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg max-h-60 overflow-hidden">
                                    <div className="p-2 border-b border-gray-200">
                                        <div className="relative">
                                            <BiSearch className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                                            <input
                                                type="text"
                                                placeholder="Search emails..."
                                                value={emailSearchQuery}
                                                onChange={(e) => setEmailSearchQuery(e.target.value)}
                                                className="w-full text-black pl-7 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        </div>
                                    </div>
                                    <div className="max-h-48 overflow-y-auto">
                                        <button
                                            onClick={() => {
                                                setSelectedEmail("");
                                                setShowEmailDropdown(false);
                                                setEmailSearchQuery("");
                                            }}
                                            className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 ${!selectedEmail ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                                        >
                                            All Emails
                                        </button>
                                        {allEmails
                                            .filter(email => email.toLowerCase().includes(emailSearchQuery.toLowerCase()))
                                            .map(email => (
                                                <button
                                                    key={email}
                                                    onClick={() => {
                                                        setSelectedEmail(email);
                                                        setShowEmailDropdown(false);
                                                        setEmailSearchQuery("");
                                                    }}
                                                    className={`w-full text-left px-3 py-2 text-xs hover:bg-blue-50 ${selectedEmail === email ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
                                                >
                                                    {email}
                                                </button>
                                            ))}
                                        {allEmails.filter(email => email.toLowerCase().includes(emailSearchQuery.toLowerCase())).length === 0 && emailSearchQuery && (
                                            <div className="px-3 py-2 text-xs text-gray-400">No emails found</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
                        <p className="text-sm text-red-800">{error}</p>
                        <button
                            onClick={() => {
                                setError(null);
                                fetchPasswords();
                            }}
                            className="px-4 py-1.5 text-sm font-medium text-red-600 border border-red-600 rounded hover:bg-red-100 transition-colors"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Passwords Table - Grouped by Tags */}
                {filteredPasswords.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Name</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Username</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">URL</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Password</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Backup Codes</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Google Auth</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Email</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Tags</th>
                                        <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Notes</th>
                                        <th className="pl-8 pr-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap sticky right-0 bg-gray-50">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td colSpan={10} className="px-4 py-12 text-center">
                                            <p className="text-xs text-gray-500">No passwords found</p>
                                            <button
                                                onClick={() => setShowAddModal(true)}
                                                className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                                            >
                                                Add Password
                                            </button>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="bg-white border border-gray-200 rounded overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead>
                                    <tr className="bg-gray-50 border-b border-gray-200">
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">Name</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[100px]">Username</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[150px]">URL</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">Password</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">Backup Codes</th>
                                        <th className="px-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[100px]">Google Auth</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[150px]">Email</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[100px]">Tags</th>
                                        <th className="px-3 py-2 text-left text-xs font-normal text-gray-500 min-w-[120px]">Notes</th>
                                        <th className="pl-8 pr-3 py-2 text-center text-xs font-normal text-gray-500 min-w-[150px] sticky right-0 bg-gray-50">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPasswords.map((password, index) => (
                                        <tr
                                            key={password.passwordId}
                                            className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                                                }`}
                                        >
                                            <td className="px-3 py-2.5 text-xs text-gray-900">
                                                <div className="truncate" title={password.name}>{password.name}</div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                <div className="truncate" title={password.username}>{password.username}</div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                <a
                                                    href={password.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-600 hover:underline truncate block"
                                                    title={password.url}
                                                >
                                                    {password.url}
                                                </a>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-xs text-gray-600 font-mono">
                                                        {visiblePasswords.has(password.passwordId) ? password.password : '••••••••'}
                                                    </span>
                                                    <button
                                                        onClick={() => togglePasswordVisibility(password.passwordId)}
                                                        className="p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
                                                    >
                                                        {visiblePasswords.has(password.passwordId) ? (
                                                            <FiEyeOff className="text-xs" />
                                                        ) : (
                                                            <FiEye className="text-xs" />
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={() => handleCopy(password.password)}
                                                        className="p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
                                                    >
                                                        {copiedValue === password.password ? (
                                                            <FiCheck className="text-xs text-green-600" />
                                                        ) : (
                                                            <FiCopy className="text-xs" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                {password.backupCodes.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1 items-center">
                                                        {password.backupCodes.slice(0, 3).map((code, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="inline-block px-1.5 py-0.5 text-xs font-mono bg-gray-100 text-gray-600 rounded"
                                                            >
                                                                {code}
                                                            </span>
                                                        ))}
                                                        {password.backupCodes.length > 3 && (
                                                            <div className="relative group inline-block">
                                                                <span className="inline-flex items-center justify-center w-5 h-5 text-[10px] font-medium text-gray-600 bg-gray-100 rounded cursor-pointer hover:bg-gray-200 transition-colors">
                                                                    +{password.backupCodes.length - 3}
                                                                </span>
                                                                <div className="fixed invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 px-3 py-2.5 bg-white/95 backdrop-blur-md border border-gray-200/80 text-gray-800 text-xs rounded-lg shadow-2xl z-[9999] whitespace-nowrap pointer-events-none"
                                                                    style={{
                                                                        transform: 'translateX(-50%) translateY(-100%)',
                                                                        marginTop: '-8px',
                                                                        left: 'var(--tooltip-x, 50%)',
                                                                        top: 'var(--tooltip-y, 0)'
                                                                    }}
                                                                    onMouseEnter={(e) => {
                                                                        const rect = e.currentTarget.previousElementSibling?.getBoundingClientRect();
                                                                        if (rect) {
                                                                            e.currentTarget.style.setProperty('--tooltip-x', `${rect.left + rect.width / 2}px`);
                                                                            e.currentTarget.style.setProperty('--tooltip-y', `${rect.top}px`);
                                                                        }
                                                                    }}>
                                                                    <div className="space-y-1.5">
                                                                        {password.backupCodes.slice(3).map((code, idx) => (
                                                                            <div key={idx} className="font-mono text-xs">
                                                                                {code}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px]">
                                                                        <div className="border-[5px] border-transparent border-t-white/95"></div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                                {password.googleAuth ? (
                                                    <FiCheck className="text-green-600 text-base inline-block" />
                                                ) : (
                                                    <FiX className="text-red-500 text-base inline-block" />
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                <div className="truncate" title={password.email}>{password.email}</div>
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                {password.tags && password.tags.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1">
                                                        {password.tags.map((tag, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="inline-block px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full"
                                                            >
                                                                {tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-xs text-gray-600">
                                                <div className="truncate" title={password.notes}>
                                                    {password.notes || <span className="text-gray-400">—</span>}
                                                </div>
                                            </td>
                                            <td className={`pl-8 pr-3 py-2.5 sticky right-0 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        onClick={() => handleView(password)}
                                                        className="text-xs text-gray-600 hover:underline"
                                                    >
                                                        View
                                                    </button>
                                                    <button
                                                        onClick={() => handleEdit(password)}
                                                        className="text-xs text-blue-600 hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(password.passwordId)}
                                                        className="text-xs text-red-600 hover:underline"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Add Password Modal */}
                {showAddModal && (
                    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-y-auto">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-4 border-b border-gray-200">
                                <h2 className="text-base font-semibold text-gray-900">
                                    {isViewMode ? "View Password" : isEditMode ? "Edit Password" : "Add Password"}
                                </h2>
                                <button
                                    onClick={() => {
                                        setShowAddModal(false);
                                        setIsEditMode(false);
                                        setIsViewMode(false);
                                        setEditingPasswordId(null);
                                        setFieldErrors({});
                                        setNewPassword({
                                            name: "",
                                            username: "",
                                            url: "",
                                            password: "",
                                            backupCodes: [],
                                            googleAuth: false,
                                            email: "",
                                            notes: "",
                                            tags: []
                                        });
                                    }}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <FiX className="text-xl" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 space-y-4">
                                {/* Name */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Name <span className="text-red-500">*</span>
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50 text-gray-900">
                                            {newPassword.name || <span className="text-gray-400">—</span>}
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                type="text"
                                                value={newPassword.name || ""}
                                                onChange={(e) => {
                                                    setNewPassword({ ...newPassword, name: e.target.value });
                                                    if (fieldErrors.name) {
                                                        setFieldErrors({ ...fieldErrors, name: undefined });
                                                    }
                                                }}
                                                placeholder="GitHub"
                                                className={`w-full text-xs px-3 py-2 border rounded focus:outline-none focus:ring-1 ${fieldErrors.name
                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                                                    }`}
                                            />
                                            {fieldErrors.name && (
                                                <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>
                                            )}
                                        </>
                                    )}
                                </div>

                                {/* Username */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Username <span className="text-red-500">*</span>
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50 text-gray-900">
                                            {newPassword.username || <span className="text-gray-400">—</span>}
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                type="text"
                                                value={newPassword.username || ""}
                                                onChange={(e) => {
                                                    setNewPassword({ ...newPassword, username: e.target.value });
                                                    if (fieldErrors.username) {
                                                        setFieldErrors({ ...fieldErrors, username: undefined });
                                                    }
                                                }}
                                                placeholder="john.doe"
                                                className={`w-full text-xs px-3 py-2 border rounded focus:outline-none focus:ring-1 ${fieldErrors.username
                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                                                    }`}
                                            />
                                            {fieldErrors.username && (
                                                <p className="text-xs text-red-500 mt-1">{fieldErrors.username}</p>
                                            )}
                                        </>
                                    )}
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Email <span className="text-red-500">*</span>
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50 text-gray-900">
                                            {newPassword.email || <span className="text-gray-400">—</span>}
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                type="email"
                                                value={newPassword.email || ""}
                                                onChange={(e) => {
                                                    setNewPassword({ ...newPassword, email: e.target.value });
                                                    if (fieldErrors.email) {
                                                        setFieldErrors({ ...fieldErrors, email: undefined });
                                                    }
                                                }}
                                                placeholder="john@example.com"
                                                className={`w-full text-xs px-3 py-2 border rounded focus:outline-none focus:ring-1 ${fieldErrors.email
                                                    ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                                                    }`}
                                            />
                                            {fieldErrors.email && (
                                                <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>
                                            )}
                                        </>
                                    )}
                                </div>

                                {/* URL */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        URL
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50">
                                            {newPassword.url ? (
                                                <a
                                                    href={newPassword.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-600 hover:underline break-all"
                                                >
                                                    {newPassword.url}
                                                </a>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                type="text"
                                                value={newPassword.url || ""}
                                                onChange={(e) => setNewPassword({ ...newPassword, url: e.target.value })}
                                                placeholder="https://github.com"
                                                className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                            />
                                            <p className="text-xs text-gray-500 mt-1">Enter the full URL including https://</p>
                                        </>
                                    )}
                                </div>

                                {/* Password */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Password <span className="text-red-500">*</span>
                                    </label>
                                    <div className="relative">
                                        {isViewMode ? (
                                            <>
                                                <div className="w-full text-xs px-3 py-2 pr-16 border border-gray-200 rounded bg-gray-50 text-gray-900 font-mono break-all">
                                                    {showModalPassword ? newPassword.password : '••••••••'}
                                                </div>
                                                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowModalPassword(!showModalPassword)}
                                                        className="p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
                                                    >
                                                        {showModalPassword ? (
                                                            <FiEyeOff className="text-sm" />
                                                        ) : (
                                                            <FiEye className="text-sm" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(newPassword.password)}
                                                        className="p-0.5 text-gray-400 hover:text-gray-600 transition-colors"
                                                    >
                                                        {copiedValue === newPassword.password ? (
                                                            <FiCheck className="text-sm text-green-600" />
                                                        ) : (
                                                            <FiCopy className="text-sm" />
                                                        )}
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <input
                                                    type={showModalPassword ? "text" : "password"}
                                                    value={newPassword.password || ""}
                                                    onChange={(e) => {
                                                        setNewPassword({ ...newPassword, password: e.target.value });
                                                        if (fieldErrors.password) {
                                                            setFieldErrors({ ...fieldErrors, password: undefined });
                                                        }
                                                    }}
                                                    placeholder="••••••••"
                                                    className={`w-full text-xs px-3 py-2 pr-8 border rounded focus:outline-none focus:ring-1 ${fieldErrors.password
                                                        ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                                                        : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                                                        }`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowModalPassword(!showModalPassword)}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                                >
                                                    {showModalPassword ? (
                                                        <FiEyeOff className="text-sm" />
                                                    ) : (
                                                        <FiEye className="text-sm" />
                                                    )}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                    {!isViewMode && fieldErrors.password && (
                                        <p className="text-xs text-red-500 mt-1">{fieldErrors.password}</p>
                                    )}
                                </div>

                                {/* Backup Codes */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Backup Codes
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50">
                                            {newPassword.backupCodes.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {newPassword.backupCodes.map((code, index) => (
                                                        <span
                                                            key={index}
                                                            className="inline-block px-2 py-1 text-xs font-mono bg-gray-200 text-gray-700 rounded"
                                                        >
                                                            {code}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={newBackupCode}
                                                    onChange={(e) => setNewBackupCode(e.target.value)}
                                                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddBackupCode())}
                                                    placeholder="ABC-123-DEF"
                                                    className="flex-1 text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleAddBackupCode}
                                                    className="px-3 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            {newPassword.backupCodes.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {newPassword.backupCodes.map((code, index) => (
                                                        <div
                                                            key={index}
                                                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-mono bg-gray-100 text-gray-700 rounded"
                                                        >
                                                            <span>{code}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveBackupCode(index)}
                                                                className="text-gray-500 hover:text-red-600 transition-colors"
                                                            >
                                                                <FiX className="text-xs" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            <p className="text-xs text-gray-500 mt-1">Add backup codes one by one</p>
                                        </>
                                    )}
                                </div>

                                {/* Google Auth */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Google Authenticator (2FA)
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50 flex items-center gap-2">
                                            {newPassword.googleAuth ? (
                                                <>
                                                    <FiCheck className="text-green-600 text-base" />
                                                    <span className="text-gray-900">Enabled</span>
                                                </>
                                            ) : (
                                                <>
                                                    <FiX className="text-red-500 text-base" />
                                                    <span className="text-gray-600">Disabled</span>
                                                </>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                id="googleAuth"
                                                checked={newPassword.googleAuth}
                                                onChange={(e) => setNewPassword({ ...newPassword, googleAuth: e.target.checked })}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <label htmlFor="googleAuth" className="text-xs text-gray-700">
                                                Enable Google Authenticator (2FA)
                                            </label>
                                        </div>
                                    )}
                                </div>

                                {/* Tags */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Tags
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50">
                                            {newPassword.tags && newPassword.tags.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {newPassword.tags.map((tag, index) => (
                                                        <span
                                                            key={index}
                                                            className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full"
                                                        >
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </div>
                                    ) : (
                                        <>
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={newTag}
                                                    onChange={(e) => setNewTag(e.target.value)}
                                                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                                                    placeholder="work, personal, etc."
                                                    className="flex-1 text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleAddTag}
                                                    className="px-3 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            {newPassword.tags.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {newPassword.tags.map((tag, index) => (
                                                        <div
                                                            key={index}
                                                            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-full"
                                                        >
                                                            <span>{tag}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveTag(index)}
                                                                className="text-blue-600 hover:text-blue-800 transition-colors"
                                                            >
                                                                <FiX className="text-xs" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            <p className="text-xs text-gray-500 mt-1">Add tags to organize your passwords</p>
                                        </>
                                    )}
                                </div>

                                {/* Notes */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">
                                        Notes
                                    </label>
                                    {isViewMode ? (
                                        <div className="w-full text-xs px-3 py-2 border border-gray-200 rounded bg-gray-50 text-gray-900 min-h-[72px] whitespace-pre-wrap">
                                            {newPassword.notes || <span className="text-gray-400">—</span>}
                                        </div>
                                    ) : (
                                        <textarea
                                            value={newPassword.notes || ""}
                                            onChange={(e) => setNewPassword({ ...newPassword, notes: e.target.value })}
                                            placeholder="Additional notes..."
                                            rows={3}
                                            className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
                                        />
                                    )}
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
                                {isViewMode ? (
                                    <button
                                        onClick={() => {
                                            setShowAddModal(false);
                                            setIsViewMode(false);
                                            setEditingPasswordId(null);
                                            setFieldErrors({});
                                            setNewPassword({
                                                name: "",
                                                username: "",
                                                url: "",
                                                password: "",
                                                backupCodes: [],
                                                googleAuth: false,
                                                email: "",
                                                notes: "",
                                                tags: []
                                            });
                                        }}
                                        className="px-4 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                    >
                                        Close
                                    </button>
                                ) : (
                                    <>
                                        <button
                                            onClick={() => {
                                                setShowAddModal(false);
                                                setIsEditMode(false);
                                                setEditingPasswordId(null);
                                                setFieldErrors({});
                                                setNewPassword({
                                                    name: "",
                                                    username: "",
                                                    url: "",
                                                    password: "",
                                                    backupCodes: [],
                                                    googleAuth: false,
                                                    email: "",
                                                    notes: "",
                                                    tags: []
                                                });
                                            }}
                                            className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={handleAddPassword}
                                            disabled={isLoading}
                                            className={`px-4 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center justify-center ${isLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
                                        >
                                            {isLoading ? (
                                                <span className="animate-spin mr-2 w-4 h-4 border-2 border-white border-t-transparent rounded-full"></span>
                                            ) : null}
                                            {isEditMode ? "Update Password" : "Add Password"}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}