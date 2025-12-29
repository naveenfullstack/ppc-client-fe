export default function BillingSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="h-8 w-32 bg-gray-200 rounded"></div>

            {/* Billing Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white border border-gray-200 rounded-lg p-5">
                        <div className="flex items-center justify-between mb-2">
                            <div className="h-3 w-24 bg-gray-200 rounded"></div>
                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                        </div>
                        <div className="h-8 w-20 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 w-16 bg-gray-200 rounded"></div>
                    </div>
                ))}
            </div>

            {/* Subscription Plans & Payment Methods */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Subscription Plans Skeleton */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="h-5 w-32 bg-gray-200 rounded"></div>
                        <div className="h-3 w-16 bg-gray-200 rounded"></div>
                    </div>
                    <div className="space-y-3">
                        {[1, 2].map((i) => (
                            <div key={i} className="border border-gray-200 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="h-5 w-24 bg-gray-200 rounded"></div>
                                    <div className="h-5 w-16 bg-gray-200 rounded"></div>
                                </div>
                                <div className="h-3 w-full bg-gray-200 rounded mb-2"></div>
                                <div className="h-3 w-3/4 bg-gray-200 rounded mb-3"></div>
                                <div className="h-8 w-full bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Payment Methods Skeleton */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="h-5 w-32 bg-gray-200 rounded"></div>
                        <div className="h-3 w-16 bg-gray-200 rounded"></div>
                    </div>
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center justify-between p-3 border border-gray-200 rounded">
                                <div className="flex items-center gap-3">
                                    <div className="w-5 h-5 bg-gray-200 rounded"></div>
                                    <div>
                                        <div className="h-4 w-32 bg-gray-200 rounded mb-1"></div>
                                        <div className="h-3 w-20 bg-gray-200 rounded"></div>
                                    </div>
                                </div>
                                <div className="h-5 w-16 bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                    <div className="h-9 w-full bg-gray-200 rounded mt-4"></div>
                </div>
            </div>

            {/* Cost Breakdown & Monthly Costs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Cost Breakdown Skeleton */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="h-5 w-28 bg-gray-200 rounded mb-4"></div>
                    <div className="space-y-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i}>
                                <div className="flex items-center justify-between mb-1">
                                    <div className="h-4 w-20 bg-gray-200 rounded"></div>
                                    <div className="h-4 w-16 bg-gray-200 rounded"></div>
                                </div>
                                <div className="w-full h-2 bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="h-4 w-24 bg-gray-200 rounded"></div>
                            <div className="h-6 w-20 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>

                {/* Monthly Costs Skeleton */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="h-5 w-40 bg-gray-200 rounded mb-4"></div>
                    <div className="h-64 flex items-end justify-between gap-2">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
                            <div key={i} className="flex-1 flex flex-col items-center gap-2">
                                <div className="w-full bg-gray-200 rounded" style={{ height: `${Math.random() * 60 + 40}%` }}></div>
                                <div className="h-3 w-6 bg-gray-200 rounded"></div>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                            <div className="h-4 w-28 bg-gray-200 rounded"></div>
                            <div className="h-6 w-20 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Payment History Skeleton */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="h-5 w-32 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center justify-between py-3 border-b border-gray-100">
                            <div className="h-4 w-20 bg-gray-200 rounded"></div>
                            <div className="h-4 w-32 bg-gray-200 rounded"></div>
                            <div className="h-4 w-24 bg-gray-200 rounded"></div>
                            <div className="h-4 w-16 bg-gray-200 rounded"></div>
                            <div className="h-5 w-20 bg-gray-200 rounded"></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
