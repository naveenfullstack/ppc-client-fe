import React from 'react';

export default function AccountSkeleton() {
    return (
        <div className="space-y-6 max-w-4xl animate-pulse">
            {/* Profile Picture Skeleton */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-200"></div>
                    <div className="flex gap-3">
                        <div className="w-32 h-10 bg-gray-200 rounded"></div>
                    </div>
                </div>
                <div className="w-48 h-3 bg-gray-200 rounded mt-3"></div>
            </div>

            {/* Name Section Skeleton */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-4 bg-gray-200 rounded"></div>
                    <div className="w-24 h-4 bg-gray-200 rounded"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <div className="w-20 h-4 bg-gray-200 rounded"></div>
                        <div className="w-full h-10 bg-gray-100 rounded border border-gray-200"></div>
                    </div>
                    <div className="space-y-2">
                        <div className="w-20 h-4 bg-gray-200 rounded"></div>
                        <div className="w-full h-10 bg-gray-100 rounded border border-gray-200"></div>
                    </div>
                </div>
            </div>

            {/* Account Security Section Skeleton */}
            <div className="bg-white rounded-lg border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                    <div className="w-32 h-5 bg-gray-200 rounded"></div>
                </div>
                <div className="p-6 space-y-6">
                    {/* Email Skeleton */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="w-12 h-4 bg-gray-200 rounded"></div>
                            <div className="w-24 h-4 bg-gray-200 rounded"></div>
                        </div>
                        <div className="w-full h-10 bg-gray-100 rounded border border-gray-200"></div>
                    </div>
                    {/* Password Skeleton */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="w-16 h-4 bg-gray-200 rounded"></div>
                            <div className="w-28 h-4 bg-gray-200 rounded"></div>
                        </div>
                        <div className="w-full h-10 bg-gray-100 rounded border border-gray-200"></div>
                    </div>
                    {/* 2-Step Skeleton */}
                    <div className="space-y-2 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <div className="w-32 h-4 bg-gray-200 rounded"></div>
                                <div className="w-48 h-3 bg-gray-200 rounded"></div>
                            </div>
                            <div className="w-11 h-6 bg-gray-200 rounded-full"></div>
                        </div>
                    </div>
                    {/* Log out Skeleton */}
                    <div className="space-y-2 pt-4 border-t border-gray-200">
                        <div className="flex items-start justify-between">
                            <div className="flex-1 space-y-2">
                                <div className="w-40 h-4 bg-gray-200 rounded"></div>
                                <div className="w-64 h-3 bg-gray-200 rounded"></div>
                            </div>
                            <div className="w-20 h-10 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                    {/* Delete Account Skeleton */}
                    <div className="space-y-2 pt-4 border-t border-gray-200">
                        <div className="flex items-start justify-between">
                            <div className="flex-1 space-y-2">
                                <div className="w-32 h-4 bg-gray-200 rounded"></div>
                                <div className="w-56 h-3 bg-gray-200 rounded"></div>
                            </div>
                            <div className="w-28 h-10 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Workspaces Section Skeleton */}
            <div className="bg-white rounded-lg border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                    <div className="w-24 h-5 bg-gray-200 rounded"></div>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg">
                                <div className="w-10 h-10 rounded bg-gray-200"></div>
                                <div className="flex-1 space-y-2">
                                    <div className="w-24 h-4 bg-gray-200 rounded"></div>
                                    <div className="w-16 h-3 bg-gray-200 rounded"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
