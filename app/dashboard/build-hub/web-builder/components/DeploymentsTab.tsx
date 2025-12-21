"use client";

export default function DeploymentsTab() {
    const deployments = [
        { id: '4Ad2ixEan', env: 'Production', status: 'Ready', time: new Date(Date.now() - 2 * 60 * 1000), branch: 'master', commit: '4d81f9f header', isCurrent: true },
        { id: '86ioQWRoa', env: 'Production', status: 'Ready', time: new Date(Date.now() - 45 * 60 * 1000), branch: 'master', commit: '4c4c277 changers', isCurrent: false },
        { id: '5rnHCDRzz', env: 'Production', status: 'Ready', time: new Date(Date.now() - 5 * 60 * 60 * 1000), branch: 'master', commit: '1b1be69 zap', isCurrent: false },
        { id: '8MXFjSqok', env: 'Production', status: 'Ready', time: new Date(Date.now() - 14 * 60 * 60 * 1000), branch: 'master', commit: '57dbfc0 resume', isCurrent: false },
        { id: '6PwLZiqD2', env: 'Production', status: 'Ready', time: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), branch: 'master', commit: '7f87568 testimonial', isCurrent: false },
        { id: 'AGbAliNgF', env: 'Production', status: 'Ready', time: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), branch: 'master', commit: 'd43ad1c remote', isCurrent: false },
        { id: 'Gk4FnyUVv', env: 'Production', status: 'Ready', time: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), branch: 'master', commit: '253f0d2 CROSS from NEXT', isCurrent: false },
        { id: '4xHheuJHv', env: 'Production', status: 'Ready', time: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), branch: 'master', commit: '7b3163a projects add', isCurrent: false },
    ];

    const formatTime = (date: Date) => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 12) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;

        // Format as date and time for > 12 hours
        const month = date.toLocaleDateString('en-US', { month: 'short' });
        const day = date.getDate();
        const year = date.getFullYear();
        const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

        return `${month} ${day}, ${year} at ${time}`;
    };

    return (
        <div className="space-y-3 max-w-4xl">
            {/* Deployment List */}
            <div className="space-y-2">
                {deployments.map((deployment) => (
                    <div
                        key={deployment.id}
                        className="bg-white border border-gray-200 rounded p-3 hover:border-gray-300 transition-colors"
                    >
                        <div className="flex items-center justify-between">
                            {/* Left Section - ID, Env, Status */}
                            <div className="flex items-center gap-4 flex-1">
                                <div className="min-w-0">
                                    <div className="text-xs font-medium text-gray-900">{deployment.id}</div>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-xs text-gray-500">{deployment.env}</span>
                                    </div>
                                </div>

                                {/* Status */}
                                <div className="flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                    <span className="text-xs text-gray-600">{deployment.status}</span>
                                </div>

                                {/* Time */}
                                <span className="text-xs text-gray-500">{formatTime(deployment.time)}</span>
                            </div>

                            {/* Right Section - Branch & Commit */}
                            <div className="flex items-center gap-4 text-xs text-gray-600">
                                <div className="flex items-center gap-1.5">


                                    {deployment.isCurrent && (
                                        <span className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                                            <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                            Current
                                        </span>
                                    )}
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                                    </svg>
                                    <span>{deployment.branch}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                                    </svg>
                                    <span>{deployment.commit}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
