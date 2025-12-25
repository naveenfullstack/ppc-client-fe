"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AddRolePage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        permissions: [] as string[],
    });

    const availablePermissions = [
        "All Access",
        "View Reports",
        "Manage Users",
        "Edit Content",
        "View Analytics",
        "Manage Billing",
        "Manage Settings",
    ];

    const togglePermission = (permission: string) => {
        setFormData({
            ...formData,
            permissions: formData.permissions.includes(permission)
                ? formData.permissions.filter((p) => p !== permission)
                : [...formData.permissions, permission],
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Here you would typically save the role data
        console.log("New role data:", formData);
        // Navigate back to the team page
        router.push("/dashboard/my-team?tab=roles");
    };

    const handleCancel = () => {
        router.push("/dashboard/my-team?tab=roles");
    };

    return (
        <DashboardLayout>
            <div className="max-w-4xl p-6">
                {/* Header */}
                <div className="mb-8">
                    <button
                        onClick={handleCancel}
                        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to My Team
                    </button>
                    <h1 className="text-2xl font-bold text-gray-900">Create New Role</h1>
                    <p className="text-sm text-gray-600 mt-1">Define a new role with specific permissions</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information Section */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-6">Basic Information</h2>

                        <div className="space-y-5">
                            {/* Role Name */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Role Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g., Content Manager"
                                    required
                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Description
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Brief description of this role"
                                    rows={3}
                                    className="w-full text-black px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Permissions Section */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-2">Permissions</h2>
                        <p className="text-sm text-gray-600 mb-6">Select the permissions for this role <span className="text-red-500">*</span></p>

                        <div className="space-y-3">
                            {availablePermissions.map((permission) => (
                                <label
                                    key={permission}
                                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                                >
                                    <input
                                        type="checkbox"
                                        checked={formData.permissions.includes(permission)}
                                        onChange={() => togglePermission(permission)}
                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-gray-700">{permission}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 justify-end pt-4">
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!formData.name || formData.permissions.length === 0}
                            className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Create Role
                        </button>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
