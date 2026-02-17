'use client';

import { useState } from 'react';
import DashboardLayout from "@/shared/layouts/DashboardLayout";

// Mock data for projects
const mockProjects = [
    { id: '1', name: 'Blue Modern Ask Me Anything', thumbnail: '/images/placeholder.jpg', type: 'facebook', editedAt: '12 minutes ago' },
    { id: '2', name: 'Blue & Purple Professional', thumbnail: '/images/placeholder.jpg', type: 'linkedin', editedAt: '15 days ago' },
    { id: '3', name: 'All In One Place', thumbnail: '/images/placeholder.jpg', type: 'linkedin', editedAt: '1 month ago' },
    { id: '4', name: 'Gold and Blue Elegant Header', thumbnail: '/images/placeholder.jpg', type: 'instagram', editedAt: '1 month ago' },
    { id: '5', name: 'White Minimalist Corporate', thumbnail: '/images/placeholder.jpg', type: 'linkedin', editedAt: '1 month ago' },
    { id: '6', name: 'Brown & Black Geometric', thumbnail: '/images/placeholder.jpg', type: 'linkedin', editedAt: '1 month ago' },
];

const mockDesigns = [
    { id: '1', name: 'Instagram Post - Sale', thumbnail: '/images/placeholder.jpg', dimensions: '1080 x 1080', editedAt: '2 days ago' },
    { id: '2', name: 'LinkedIn Banner', thumbnail: '/images/placeholder.jpg', dimensions: '1584 x 396', editedAt: '1 week ago' },
    { id: '3', name: 'Facebook Cover', thumbnail: '/images/placeholder.jpg', dimensions: '820 x 312', editedAt: '2 weeks ago' },
    { id: '4', name: 'YouTube Thumbnail', thumbnail: '/images/placeholder.jpg', dimensions: '1280 x 720', editedAt: '3 weeks ago' },
    { id: '5', name: 'Twitter Header', thumbnail: '/images/placeholder.jpg', dimensions: '1500 x 500', editedAt: '1 month ago' },
    { id: '6', name: 'Email Header', thumbnail: '/images/placeholder.jpg', dimensions: '600 x 200', editedAt: '1 month ago' },
];

type FilterType = 'all' | 'image' | 'video' | 'presentation';

export default function CanvaPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<FilterType>('all');

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'facebook':
                return (
                    <div className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center">
                        <span className="text-white text-[8px] font-bold">f</span>
                    </div>
                );
            case 'linkedin':
                return (
                    <div className="w-4 h-4 rounded bg-blue-700 flex items-center justify-center">
                        <span className="text-white text-[8px] font-bold">in</span>
                    </div>
                );
            case 'instagram':
                return (
                    <div className="w-4 h-4 rounded bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 flex items-center justify-center">
                        <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073z" />
                        </svg>
                    </div>
                );
            default:
                return (
                    <div className="w-4 h-4 rounded bg-gray-400 flex items-center justify-center">
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                );
        }
    };

    return (
        <DashboardLayout>
            <div className="p-4 sm:p-6">
                {/* Header with gradient background */}
                <div className="relative mb-6 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 pt-12 pb-10 bg-gradient-to-r from-cyan-100 via-purple-100 to-pink-100">
                    <div className="max-w-3xl mx-auto text-center">
                        {/* Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white rounded-full shadow-sm border border-gray-200 mb-6">
                            <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                            <span className="text-xs font-medium text-gray-700">Design Studio</span>
                        </div>

                        {/* Main Heading */}
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                            Create stunning designs
                        </h1>
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary mb-4">
                            Your audience will love.
                        </h2>

                        {/* Subtitle */}
                        <p className="text-sm sm:text-base text-gray-600 mb-6">
                            Social Media Posts, Banners, Thumbnails, Presentations & More
                        </p>

                        {/* Search Bar */}
                        <div className="relative max-w-xl mx-auto mb-4">
                            <div className="flex items-center bg-white rounded-full shadow-sm border border-gray-200 overflow-hidden">
                                <div className="pl-4 flex items-center pointer-events-none">
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search templates, designs, and projects..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="flex-1 px-3 py-3 text-sm bg-transparent focus:outline-none"
                                />
                                <button className="px-5 py-2.5 mr-1 text-sm font-medium text-white bg-primary rounded-full hover:opacity-90 transition-opacity">
                                    Search
                                </button>
                            </div>
                        </div>

                        {/* Popular Tags */}
                        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                            <span className="text-gray-500">Popular:</span>
                            <button className="text-primary hover:underline font-medium">Instagram Post</button>
                            <span className="text-gray-300">•</span>
                            <button className="text-primary hover:underline font-medium">YouTube Thumbnail</button>
                            <span className="text-gray-300">•</span>
                            <button className="text-primary hover:underline font-medium">LinkedIn Banner</button>
                            <span className="text-gray-300">•</span>
                            <button className="text-primary hover:underline font-medium">Presentation</button>
                        </div>
                    </div>
                </div>

                {/* Filters and View Options */}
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
                            Owner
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
                        <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Recents Section */}
                <div className="mb-6">
                    <h2 className="text-sm font-semibold text-gray-900 mb-3">Recents</h2>

                    <div className="relative">
                        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                            {mockProjects.map((project) => (
                                <div
                                    key={project.id}
                                    className="flex-shrink-0 w-36 group cursor-pointer"
                                >
                                    <div className="relative aspect-[4/3] bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg overflow-hidden mb-2 border border-gray-200 group-hover:border-primary/50 transition-colors">
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        {/* Hover overlay */}
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                                    </div>
                                    <h3 className="text-xs font-medium text-gray-900 truncate">{project.name}</h3>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        {getTypeIcon(project.type)}
                                        <span className="text-[10px] text-gray-500">Edited {project.editedAt}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* Scroll indicator */}
                        <div className="absolute right-0 top-0 bottom-2 w-8 bg-gradient-to-l from-gray-50 to-transparent pointer-events-none flex items-center justify-end pr-1">
                            <div className="w-6 h-6 bg-white rounded-full shadow border border-gray-200 flex items-center justify-center">
                                <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Designs Section */}
                <div className="mb-6">
                    <h2 className="text-sm font-semibold text-gray-900 mb-3">Designs</h2>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                        {mockDesigns.map((design) => (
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
                                    {/* Hover actions */}
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-start justify-end p-2 opacity-0 group-hover:opacity-100">
                                        <div className="flex items-center gap-1">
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
                                <p className="text-[10px] text-gray-500">{design.dimensions} • {design.editedAt}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Empty State - shown when no projects exist */}
                {mockProjects.length === 0 && mockDesigns.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h3 className="text-sm font-medium text-gray-900 mb-1">No projects yet</h3>
                        <p className="text-xs text-gray-500 mb-4">Create your first design to get started</p>
                        <button className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-primary rounded-lg hover:opacity-90 transition-opacity">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Create Design
                        </button>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}