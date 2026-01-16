"use client";

export default function MarketplaceSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
                    <div className="flex gap-3">
                        <div className="w-12 h-12 bg-gray-200 rounded" />
                        <div className="flex-1 min-w-0">
                            <div className="w-3/4 h-4 bg-gray-200 rounded mb-2" />
                            <div className="w-1/2 h-3 bg-gray-200 rounded mb-3" />
                            <div className="w-full h-3 bg-gray-200 rounded" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
