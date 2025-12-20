export default function WorkspaceSettingsSkeleton() {
    return (
        <div className="max-w-4xl space-y-6 animate-pulse">
            {/* Title */}
            <div className="h-8 w-64 bg-gray-200 rounded"></div>

            {/* Workspace Image Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-start gap-6">
                    <div className="w-20 h-20 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1 space-y-2">
                        <div className="h-10 w-36 bg-gray-200 rounded"></div>
                        <div className="h-4 w-64 bg-gray-100 rounded"></div>
                    </div>
                </div>
            </div>

            {/* Workspace Details Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="h-6 w-40 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-4">
                    <div>
                        <div className="h-4 w-32 bg-gray-200 rounded mb-2"></div>
                        <div className="h-10 w-full bg-gray-100 rounded"></div>
                    </div>
                    <div>
                        <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                        <div className="h-10 w-full bg-gray-100 rounded"></div>
                    </div>
                </div>
            </div>

            {/* Billing Information Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="h-6 w-40 bg-gray-200 rounded"></div>
                    <div className="h-10 w-32 bg-gray-200 rounded"></div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                        <div className="space-y-2 flex-1">
                            <div className="h-5 w-24 bg-gray-200 rounded"></div>
                            <div className="h-4 w-full max-w-xs bg-gray-100 rounded"></div>
                        </div>
                        <div className="space-y-1">
                            <div className="h-7 w-20 bg-gray-200 rounded ml-auto"></div>
                            <div className="h-3 w-16 bg-gray-100 rounded ml-auto"></div>
                        </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-blue-200 space-y-2">
                        <div className="h-4 w-28 bg-gray-200 rounded"></div>
                        <div className="space-y-1">
                            <div className="h-3 w-full max-w-xs bg-gray-100 rounded"></div>
                            <div className="h-3 w-full max-w-sm bg-gray-100 rounded"></div>
                            <div className="h-3 w-full max-w-md bg-gray-100 rounded"></div>
                        </div>
                    </div>
                </div>
                <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="h-4 w-32 bg-gray-200 rounded"></div>
                        <div className="h-4 w-24 bg-gray-200 rounded"></div>
                    </div>
                </div>
            </div>

            {/* Super Admins Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="h-6 w-40 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-3">
                    {[1, 2].map((i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0"></div>
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                <div className="h-3 w-48 bg-gray-100 rounded"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
                <div className="h-10 w-32 bg-gray-200 rounded"></div>
            </div>
        </div>
    );
}
