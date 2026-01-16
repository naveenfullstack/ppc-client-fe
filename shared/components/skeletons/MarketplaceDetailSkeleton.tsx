"use client";

export default function MarketplaceDetailSkeleton() {
    return (
        <div className="max-w-6xl space-y-6 p-6">
            {/* Header skeleton */}
            <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded animate-pulse" />
                    <div>
                        <div className="w-48 h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="w-64 h-3 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                </div>
                <div className="w-28 h-9 bg-gray-200 rounded animate-pulse" />
            </div>

            {/* Media skeleton */}
            <div className="bg-white rounded-lg">
                <div className="block lg:hidden p-4">
                    <div className="w-full aspect-video bg-gray-200 rounded animate-pulse" />
                </div>
                <div className="hidden lg:grid grid-cols-1 lg:grid-cols-[1fr_23.7%] gap-3 p-4">
                    <div className="w-full aspect-video bg-gray-200 rounded animate-pulse" />
                    <div className="flex flex-col gap-3">
                        <div className="w-full aspect-video bg-gray-200 rounded animate-pulse" />
                        <div className="w-full aspect-video bg-gray-200 rounded animate-pulse" />
                        <div className="w-full aspect-video bg-gray-200 rounded animate-pulse" />
                    </div>
                </div>
            </div>

            {/* Description skeleton */}
            <div className="bg-white rounded-lg p-4">
                <div className="w-full h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                <div className="w-full h-3 bg-gray-200 rounded animate-pulse mb-1"></div>
                <div className="w-3/4 h-3 bg-gray-200 rounded animate-pulse"></div>
            </div>

            {/* Features skeleton */}
            <div className="bg-white rounded-lg p-4">
                <div className="w-40 h-4 bg-gray-200 rounded animate-pulse mb-3"></div>
                <ul className="space-y-3">
                    <li className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-gray-200 rounded animate-pulse" />
                        <div className="w-2/3 h-3 bg-gray-200 rounded animate-pulse" />
                    </li>
                    <li className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-gray-200 rounded animate-pulse" />
                        <div className="w-1/2 h-3 bg-gray-200 rounded animate-pulse" />
                    </li>
                    <li className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-gray-200 rounded animate-pulse" />
                        <div className="w-1/3 h-3 bg-gray-200 rounded animate-pulse" />
                    </li>
                </ul>
            </div>

            {/* Pricing skeleton */}
            <div className="bg-white rounded-lg p-4">
                <div className="w-40 h-4 bg-gray-200 rounded animate-pulse mb-3"></div>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="border border-gray-100 rounded-lg p-4 bg-gray-50">
                            <div className="w-24 h-3 bg-gray-200 rounded animate-pulse mb-2"></div>
                            <div className="w-20 h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
                            <div className="w-full h-3 bg-gray-200 rounded animate-pulse mb-3"></div>
                            <ul className="space-y-2">
                                <li className="w-full h-2 bg-gray-200 rounded animate-pulse"></li>
                                <li className="w-5/6 h-2 bg-gray-200 rounded animate-pulse"></li>
                                <li className="w-2/3 h-2 bg-gray-200 rounded animate-pulse"></li>
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
