"use client";

import { useState } from 'react';
import MediaSelectionPopup from '@/shared/components/globalComponents/MediaSelectionPopup';

type DeploymentStage = 'idle' | 'preparing' | 'building' | 'uploading' | 'deploying' | 'completed' | 'failed';

interface Asset {
    id: string;
    name: string;
    type: 'Image' | 'Video' | 'Document';
    size: string;
    url: string;
    created: string;
    isPrivate: boolean;
}

export default function DeploymentsTab() {
    const [deploymentStage, setDeploymentStage] = useState<DeploymentStage>('idle');
    const [progress, setProgress] = useState(0);
    const [showMediaPopup, setShowMediaPopup] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

    const handleDeploy = () => {
        if (!selectedAsset) {
            // Open media selection popup if no asset is selected
            setShowMediaPopup(true);
            return;
        }

        // Start deployment with selected asset
        setDeploymentStage('preparing');
        setProgress(0);

        // Simulate deployment stages
        setTimeout(() => {
            setDeploymentStage('building');
            setProgress(25);
        }, 1500);

        setTimeout(() => {
            setDeploymentStage('uploading');
            setProgress(50);
        }, 3000);

        setTimeout(() => {
            setDeploymentStage('deploying');
            setProgress(75);
        }, 4500);

        setTimeout(() => {
            setDeploymentStage('completed');
            setProgress(100);
        }, 6000);

        // Reset after completion
        setTimeout(() => {
            setDeploymentStage('idle');
            setProgress(0);
        }, 8000);
    };

    const handleSelectAsset = (asset: Asset) => {
        setSelectedAsset(asset);
        setShowMediaPopup(false);
        // Automatically start deployment after asset selection
        setTimeout(() => {
            handleDeploy();
        }, 100);
    };

    const getStageIcon = (stage: DeploymentStage) => {
        switch (stage) {
            case 'preparing':
                return (
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                );
            case 'building':
                return (
                    <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                );
            case 'uploading':
                return (
                    <svg className="w-4 h-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                );
            case 'deploying':
                return (
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                );
            case 'completed':
                return (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                );
            case 'failed':
                return (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                );
            default:
                return null;
        }
    };

    const getStageColor = (stage: DeploymentStage) => {
        switch (stage) {
            case 'completed':
                return 'text-green-600 bg-green-50';
            case 'failed':
                return 'text-red-600 bg-red-50';
            default:
                return 'text-blue-600 bg-blue-50';
        }
    };

    const getStageText = (stage: DeploymentStage) => {
        switch (stage) {
            case 'preparing':
                return 'Preparing...';
            case 'building':
                return 'Building...';
            case 'uploading':
                return 'Uploading...';
            case 'deploying':
                return 'Deploying...';
            case 'completed':
                return 'Deployment Completed!';
            case 'failed':
                return 'Deployment Failed';
            default:
                return '';
        }
    };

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
            {/* Deploy Button and Process UI */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleDeploy}
                        disabled={deploymentStage !== 'idle'}
                        className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded transition-all ${
                            deploymentStage !== 'idle'
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                        }`}
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        Upload Code
                    </button>

                    {selectedAsset && deploymentStage === 'idle' && (
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded text-xs">
                            <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-green-700 font-medium">Asset selected: {selectedAsset.name.substring(0, 30)}...</span>
                            <button 
                                onClick={() => setSelectedAsset(null)}
                                className="text-green-600 hover:text-green-800"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>

                {deploymentStage !== 'idle' && (
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium ${getStageColor(deploymentStage)}`}>
                        {getStageIcon(deploymentStage)}
                        <span>{getStageText(deploymentStage)}</span>
                        {deploymentStage !== 'completed' && deploymentStage !== 'failed' && (
                            <span className="ml-1 text-xs opacity-75">{progress}%</span>
                        )}
                    </div>
                )}
            </div>

            {/* Deployment Process Progress Bar */}
            {deploymentStage !== 'idle' && deploymentStage !== 'completed' && (
                <div className="bg-white border border-gray-200 rounded p-4">
                    <div className="space-y-3">
                        {/* Progress Bar */}
                        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div
                                className="bg-blue-600 h-full transition-all duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        {/* Stage Details */}
                        <div className="grid grid-cols-4 gap-2 text-xs">
                            <div className={`flex flex-col items-center gap-1 p-2 rounded ${
                                deploymentStage === 'preparing' ? 'bg-blue-50' : progress >= 25 ? 'bg-green-50' : 'bg-gray-50'
                            }`}>
                                <svg className={`w-3.5 h-3.5 ${
                                    deploymentStage === 'preparing' ? 'text-blue-600 animate-spin' : progress >= 25 ? 'text-green-600' : 'text-gray-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className={`font-medium ${
                                    deploymentStage === 'preparing' ? 'text-blue-600' : progress >= 25 ? 'text-green-600' : 'text-gray-500'
                                }`}>Preparing</span>
                            </div>

                            <div className={`flex flex-col items-center gap-1 p-2 rounded ${
                                deploymentStage === 'building' ? 'bg-blue-50' : progress >= 50 ? 'bg-green-50' : 'bg-gray-50'
                            }`}>
                                <svg className={`w-3.5 h-3.5 ${
                                    deploymentStage === 'building' ? 'text-blue-600 animate-pulse' : progress >= 50 ? 'text-green-600' : 'text-gray-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                </svg>
                                <span className={`font-medium ${
                                    deploymentStage === 'building' ? 'text-blue-600' : progress >= 50 ? 'text-green-600' : 'text-gray-500'
                                }`}>Building</span>
                            </div>

                            <div className={`flex flex-col items-center gap-1 p-2 rounded ${
                                deploymentStage === 'uploading' ? 'bg-blue-50' : progress >= 75 ? 'bg-green-50' : 'bg-gray-50'
                            }`}>
                                <svg className={`w-3.5 h-3.5 ${
                                    deploymentStage === 'uploading' ? 'text-blue-600 animate-bounce' : progress >= 75 ? 'text-green-600' : 'text-gray-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                <span className={`font-medium ${
                                    deploymentStage === 'uploading' ? 'text-blue-600' : progress >= 75 ? 'text-green-600' : 'text-gray-500'
                                }`}>Uploading</span>
                            </div>

                            <div className={`flex flex-col items-center gap-1 p-2 rounded ${
                                deploymentStage === 'deploying' ? 'bg-blue-50' : progress >= 100 ? 'bg-green-50' : 'bg-gray-50'
                            }`}>
                                <svg className={`w-3.5 h-3.5 ${
                                    deploymentStage === 'deploying' ? 'text-blue-600 animate-spin' : progress >= 100 ? 'text-green-600' : 'text-gray-400'
                                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                                </svg>
                                <span className={`font-medium ${
                                    deploymentStage === 'deploying' ? 'text-blue-600' : progress >= 100 ? 'text-green-600' : 'text-gray-500'
                                }`}>Deploying</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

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

            {/* Media Selection Popup */}
            <MediaSelectionPopup
                isOpen={showMediaPopup}
                onClose={() => setShowMediaPopup(false)}
                onSelectAsset={handleSelectAsset}
            />
        </div>
    );
}
