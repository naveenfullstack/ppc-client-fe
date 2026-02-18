'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from "@/shared/layouts/DashboardLayout";

// Status type for design requests
type RequestStatus = 'pending' | 'in-progress' | 'completed' | 'revision';

// Mock data for design requests
const mockDesignRequests = [
    {
        id: '1',
        name: 'Instagram Post - Summer Sale Campaign',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '1080 x 1080',
        status: 'completed' as RequestStatus,
        submittedAt: '2 days ago',
        completedAt: '1 day ago',
        description: 'Need a vibrant summer sale post with beach theme and 50% off messaging'
    },
    {
        id: '2',
        name: 'LinkedIn Company Banner',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '1584 x 396',
        status: 'in-progress' as RequestStatus,
        submittedAt: '3 days ago',
        description: 'Professional banner showcasing our tech services'
    },
    {
        id: '3',
        name: 'Facebook Event Cover',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '820 x 312',
        status: 'pending' as RequestStatus,
        submittedAt: '1 hour ago',
        description: 'Cover image for our annual conference event'
    },
    {
        id: '4',
        name: 'YouTube Thumbnail - Product Review',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '1280 x 720',
        status: 'completed' as RequestStatus,
        submittedAt: '1 week ago',
        completedAt: '5 days ago',
        description: 'Eye-catching thumbnail for tech product review video'
    },
    {
        id: '5',
        name: 'Twitter Header Rebrand',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '1500 x 500',
        status: 'revision' as RequestStatus,
        submittedAt: '4 days ago',
        description: 'Updated header with new brand colors - revision requested for font change'
    },
    {
        id: '6',
        name: 'Email Newsletter Header',
        thumbnail: '/images/placeholder.jpg',
        dimensions: '600 x 200',
        status: 'completed' as RequestStatus,
        submittedAt: '2 weeks ago',
        completedAt: '10 days ago',
        description: 'Monthly newsletter header with holiday theme'
    },
];

// Design types/templates
const designTypes = [
    { id: 'instagram-post', name: 'Instagram Post', dimensions: '1080 x 1080', icon: '📸' },
    { id: 'instagram-story', name: 'Instagram Story', dimensions: '1080 x 1920', icon: '📱' },
    { id: 'facebook-post', name: 'Facebook Post', dimensions: '1200 x 630', icon: '👥' },
    { id: 'linkedin-banner', name: 'LinkedIn Banner', dimensions: '1584 x 396', icon: '💼' },
    { id: 'youtube-thumbnail', name: 'YouTube Thumbnail', dimensions: '1280 x 720', icon: '▶️' },
    { id: 'twitter-header', name: 'Twitter/X Header', dimensions: '1500 x 500', icon: '🐦' },
    { id: 'presentation', name: 'Presentation', dimensions: '1920 x 1080', icon: '📊' },
    { id: 'custom', name: 'Custom Size', dimensions: 'Any size', icon: '✨' },
];

type FilterStatus = 'all' | 'pending' | 'in-progress' | 'completed' | 'revision';

export default function DesignPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
    const [showRequestModal, setShowRequestModal] = useState(false);
    const [selectedType, setSelectedType] = useState('');
    const [requestDescription, setRequestDescription] = useState('');

    const getStatusBadge = (status: RequestStatus) => {
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-yellow-100 text-yellow-700 rounded-full">
                        <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></span>
                        Pending
                    </span>
                );
            case 'in-progress':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-blue-100 text-blue-700 rounded-full">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>
                        In Progress
                    </span>
                );
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-green-100 text-green-700 rounded-full">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                        Completed
                    </span>
                );
            case 'revision':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-purple-100 text-purple-700 rounded-full">
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
                        Revision
                    </span>
                );
        }
    };

    const filteredRequests = mockDesignRequests.filter(req => {
        if (filterStatus !== 'all' && req.status !== filterStatus) return false;
        if (searchQuery && !req.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
    });

    const stats = {
        total: mockDesignRequests.length,
        pending: mockDesignRequests.filter(r => r.status === 'pending').length,
        inProgress: mockDesignRequests.filter(r => r.status === 'in-progress').length,
        completed: mockDesignRequests.filter(r => r.status === 'completed').length,
    };

    return (
        <DashboardLayout>
            <div className="p-4 sm:p-6">
                {/* Header with gradient background */}
                <div className="relative mb-6 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 pt-10 pb-8 bg-gradient-to-r from-cyan-100 via-purple-100 to-pink-100">
                    <div className="max-w-4xl mx-auto text-center">
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white rounded-full shadow-sm border border-gray-200 mb-4">
                            <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                            <span className="text-xs font-medium text-gray-700">Design Studio</span>
                        </div>

                        {/* Main Heading */}
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">
                            Tell us what you need
                        </h1>
                        <h2 className="text-2xl sm:text-3xl font-bold text-primary mb-3">
                            We'll create it for you.
                        </h2>

                        {/* Subtitle */}
                        <p className="text-sm text-gray-600 mb-5">
                            Submit your design requirements and our team will craft stunning visuals for you
                        </p>

                        {/* How It Works - Inline Steps */}
                        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-6">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white text-primary rounded-full flex items-center justify-center text-xs font-bold shadow-sm">1</div>
                                <span className="text-xs text-gray-700 hidden sm:block">Submit</span>
                            </div>
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white text-primary rounded-full flex items-center justify-center text-xs font-bold shadow-sm">2</div>
                                <span className="text-xs text-gray-700 hidden sm:block">We Design</span>
                            </div>
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white text-primary rounded-full flex items-center justify-center text-xs font-bold shadow-sm">3</div>
                                <span className="text-xs text-gray-700 hidden sm:block">Review</span>
                            </div>
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 bg-white text-primary rounded-full flex items-center justify-center text-xs font-bold shadow-sm">4</div>
                                <span className="text-xs text-gray-700 hidden sm:block">Download</span>
                            </div>
                        </div>

                        {/* CTA Button */}
                        <button
                            onClick={() => setShowRequestModal(true)}
                            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-primary rounded-full hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Submit New Design Request
                        </button>

                        {/* Quick Stats */}
                        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-6 text-sm">
                            <div className="text-center">
                                <p className="text-xl font-bold text-gray-900">{stats.total}</p>
                                <p className="text-[10px] text-gray-500">Total</p>
                            </div>
                            <div className="w-px h-6 bg-gray-300"></div>
                            <div className="text-center">
                                <p className="text-xl font-bold text-yellow-600">{stats.pending}</p>
                                <p className="text-[10px] text-gray-500">Pending</p>
                            </div>
                            <div className="w-px h-6 bg-gray-300"></div>
                            <div className="text-center">
                                <p className="text-xl font-bold text-blue-600">{stats.inProgress}</p>
                                <p className="text-[10px] text-gray-500">In Progress</p>
                            </div>
                            <div className="w-px h-6 bg-gray-300"></div>
                            <div className="text-center">
                                <p className="text-xl font-bold text-green-600">{stats.completed}</p>
                                <p className="text-[10px] text-gray-500">Completed</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors">
                            Type
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors">
                            Category
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors">
                            Status
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        <button className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors">
                            Date modified
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        {/* Sort */}
                        <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                            </svg>
                        </button>
                        {/* Add New */}
                        <button
                            onClick={() => setShowRequestModal(true)}
                            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Designs Section */}
                <div className="mb-6">
                    <h2 className="text-sm font-semibold text-gray-900 mb-3">Your Designs</h2>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {filteredRequests.map((design) => (
                            <div
                                key={design.id}
                                className="group cursor-pointer"
                            >
                                <div className="relative aspect-[4/3] bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg overflow-hidden mb-2 border border-gray-200 group-hover:border-primary/50 transition-colors">
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    {/* Status Badge */}
                                    <div className="absolute top-2 right-2">
                                        {getStatusBadge(design.status)}
                                    </div>
                                    {/* Hover actions */}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-start justify-end p-2 opacity-0 group-hover:opacity-100">
                                        <div className="flex items-center gap-1 mt-6">
                                            <button className="p-1 bg-white rounded shadow-sm hover:bg-gray-100 transition-colors">
                                                <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                                </svg>
                                            </button>
                                            <button className="p-1 bg-white rounded shadow-sm hover:bg-gray-100 transition-colors">
                                                <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <h3 className="text-xs font-medium text-gray-900 truncate">{design.name}</h3>
                                <p className="text-[10px] text-gray-500">{design.dimensions} • {design.submittedAt}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Empty State */}
                {filteredRequests.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h3 className="text-sm font-medium text-gray-900 mb-1">No designs yet</h3>
                        <p className="text-xs text-gray-500 mb-4">Submit your first design request to get started</p>
                        <button
                            onClick={() => setShowRequestModal(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-primary rounded-lg hover:opacity-90 transition-opacity"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Submit Design Request
                        </button>
                    </div>
                )}

                {/* Request Modal */}
                {showRequestModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between p-6 border-b border-gray-100">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Submit Design Request</h3>
                                    <p className="text-xs text-gray-500 mt-1">Tell us what you need and we'll create it for you</p>
                                </div>
                                <button
                                    onClick={() => setShowRequestModal(false)}
                                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            {/* Modal Content */}
                            <div className="p-6 space-y-6">
                                {/* Design Type Selection */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-3">What type of design do you need?</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {designTypes.map((type) => (
                                            <button
                                                key={type.id}
                                                onClick={() => setSelectedType(type.id)}
                                                className={`p-3 rounded-xl border-2 transition-all text-center ${selectedType === type.id ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'}`}
                                            >
                                                <span className="text-2xl block mb-1">{type.icon}</span>
                                                <span className="text-xs font-medium text-gray-900 block">{type.name}</span>
                                                <span className="text-[10px] text-gray-400">{type.dimensions}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Project Name */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Project Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g., Summer Sale Instagram Post"
                                        className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                    />
                                </div>

                                {/* Description */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Describe your design requirements</label>
                                    <textarea
                                        rows={4}
                                        value={requestDescription}
                                        onChange={(e) => setRequestDescription(e.target.value)}
                                        placeholder="Please include:
• What message or text should be displayed
• Color preferences or brand colors
• Style (modern, minimal, vibrant, elegant, etc.)
• Any reference images or inspiration
• Specific elements you want included"
                                        className="w-full px-4 py-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                                    />
                                </div>

                                {/* File Upload */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Attach Reference Files (Optional)</label>
                                    <div className="border-2 border-dashed border-gray-200 rounded-lg p-6 text-center hover:border-primary/50 transition-colors cursor-pointer">
                                        <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                        <p className="text-xs text-gray-500">Drag & drop files or <span className="text-primary font-medium">browse</span></p>
                                        <p className="text-[10px] text-gray-400 mt-1">PNG, JPG, PDF up to 10MB</p>
                                    </div>
                                </div>

                                {/* Priority */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                                    <div className="flex gap-3">
                                        <label className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                                            <input type="radio" name="priority" value="normal" defaultChecked className="text-primary" />
                                            <span className="text-sm text-gray-700">Normal (2-3 days)</span>
                                        </label>
                                        <label className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                                            <input type="radio" name="priority" value="urgent" className="text-primary" />
                                            <span className="text-sm text-gray-700">Urgent (24 hours)</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
                                <button
                                    onClick={() => setShowRequestModal(false)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => {
                                        setShowRequestModal(false);
                                        // TODO: Submit request logic
                                    }}
                                    className="px-6 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:opacity-90 transition-opacity"
                                >
                                    Submit Request
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}