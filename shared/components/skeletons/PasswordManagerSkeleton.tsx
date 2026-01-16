export default function PasswordManagerSkeleton() {
    return (
        <div className="p-6 overflow-x-hidden">
            {/* Header Skeleton */}
            <div className="mb-6 max-w-full">
                <div className="flex items-center justify-between mb-4 gap-4">
                    <div className="min-w-0">
                        <div className="h-6 w-48 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-3 w-64 bg-gray-200 rounded animate-pulse mt-2"></div>
                    </div>
                    <div className="h-8 w-32 bg-gray-200 rounded animate-pulse flex-shrink-0"></div>
                </div>

                {/* Search Skeleton */}
                <div className="flex items-center gap-2 bg-white">
                    <div className="flex-1 relative">
                        <div className="h-9 w-full bg-gray-200 rounded animate-pulse"></div>
                    </div>
                </div>
            </div>

            {/* Table Skeleton */}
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
                                <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Notes</th>
                                <th className="px-4 py-2 text-left text-xs font-normal text-gray-500 whitespace-nowrap">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[1, 2, 3, 4, 5].map((index) => (
                                <tr
                                    key={index}
                                    className={`border-b border-gray-100 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}
                                >
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-12 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-28 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="h-4 w-36 bg-gray-200 rounded animate-pulse"></div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                        <div className="flex items-center gap-1.5">
                                            <div className="h-6 w-6 bg-gray-200 rounded animate-pulse"></div>
                                            <div className="h-6 w-6 bg-gray-200 rounded animate-pulse"></div>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
