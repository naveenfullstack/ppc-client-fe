"use client";
import { useState } from "react";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

export default function Media() {
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const files = [
        { id: 1, type: 'folder', name: 'Client Assets', modified: 'Modified last week', items: '24 items', icon: '📁', color: 'orange' },
        { id: 2, type: 'folder', name: 'Marketing Materials', modified: 'Modified 2 days ago', items: '15 items', icon: '📁', color: 'orange' },
        { id: 3, type: 'pdf', name: 'Project Proposal 2024.pdf', modified: 'Modified 2 hours ago', size: '2.4 MB', icon: '📄', color: 'blue' },
        { id: 4, type: 'image', name: 'Product_Image_001.jpg', modified: 'Modified yesterday', size: '5.8 MB', icon: '🖼️', color: 'green' },
        { id: 5, type: 'video', name: 'Marketing_Video_Final.mp4', modified: 'Modified 3 days ago', size: '45.2 MB', icon: '🎬', color: 'purple' },
        { id: 6, type: 'excel', name: 'Sales_Report_Q4.xlsx', modified: 'Modified 5 days ago', size: '1.2 MB', icon: '📊', color: 'emerald' },
        { id: 7, type: 'doc', name: 'Meeting_Notes.docx', modified: 'Modified 1 week ago', size: '856 KB', icon: '📝', color: 'sky' },
        { id: 8, type: 'image', name: 'Banner_Design_v2.png', modified: 'Modified 1 week ago', size: '3.4 MB', icon: '🖼️', color: 'green' },
        { id: 9, type: 'folder', name: 'Design Assets', modified: 'Modified 2 weeks ago', items: '42 items', icon: '📁', color: 'orange' },
        { id: 10, type: 'ppt', name: 'Q4_Presentation.pptx', modified: 'Modified 2 weeks ago', size: '12.5 MB', icon: '📊', color: 'red' },
        { id: 11, type: 'zip', name: 'Project_Archive.zip', modified: 'Modified 3 weeks ago', size: '156 MB', icon: '🗜️', color: 'gray' },
    ];

    const getColorClass = (color: string) => {
        const colors: any = {
            orange: 'bg-orange-50 text-orange-600',
            blue: 'bg-blue-50 text-blue-600',
            green: 'bg-green-50 text-green-600',
            purple: 'bg-purple-50 text-purple-600',
            emerald: 'bg-emerald-50 text-emerald-600',
            sky: 'bg-sky-50 text-sky-600',
            red: 'bg-red-50 text-red-600',
            gray: 'bg-gray-100 text-gray-600',
        };
        return colors[color] || colors.gray;
    };

    return (
        <ProtectedRoute>
            <div className="flex h-screen bg-white text-black overflow-hidden">
                <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>
                <div className="w-full flex flex-col h-screen">
                    <DefaultHeader />

                    <div className="flex-1 bg-gray-50 flex relative overflow-hidden">
                        {/* Main Content */}
                        <div className={`flex-1 flex flex-col transition-all duration-300 overflow-y-auto ${selectedItem ? 'mr-80' : ''}`}>
                            {/* Header Section */}
                            <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
                                <div className="flex items-center justify-between">
                                    <div className="relative flex-1 max-w-2xl">
                                        <input
                                            type="text"
                                            placeholder="Type to search..."
                                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                                        />
                                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                            </svg>
                                        </button>
                                        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                            </svg>
                                            New
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Storage Metrics */}
                            <div className="px-6 pt-6 pb-4">
                                <div className="grid grid-cols-4 gap-4">
                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                                                    <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                                                    <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mb-1">Total Storage</p>
                                        <p className="text-2xl font-bold text-gray-900">250 GB</p>
                                        <p className="text-xs text-gray-500 mt-1">of 500 GB</p>
                                    </div>

                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                                                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mb-1">Images</p>
                                        <p className="text-2xl font-bold text-gray-900">45.8 GB</p>
                                        <p className="text-xs text-green-600 mt-1">+2.3 GB this month</p>
                                    </div>

                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                                                <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mb-1">Videos</p>
                                        <p className="text-2xl font-bold text-gray-900">128 GB</p>
                                        <p className="text-xs text-purple-600 mt-1">+15.2 GB this month</p>
                                    </div>

                                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center">
                                                <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-500 mb-1">Documents</p>
                                        <p className="text-2xl font-bold text-gray-900">76.2 GB</p>
                                        <p className="text-xs text-orange-600 mt-1">+5.1 GB this month</p>
                                    </div>
                                </div>
                            </div>

                            {/* Files List */}
                            <div className="px-6 pb-6">
                                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                                    {files.map((file, index) => (
                                        <div
                                            key={file.id}
                                            onClick={() => setSelectedItem(file)}
                                            className={`flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer ${index !== files.length - 1 ? 'border-b border-gray-100' : ''
                                                } ${selectedItem?.id === file.id ? 'bg-blue-50' : ''}`}
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className={`w-9 h-9 ${getColorClass(file.color)} rounded flex items-center justify-center flex-shrink-0 text-lg`}>
                                                    {file.icon}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                                                    <p className="text-xs text-gray-500">{file.modified} • {file.items || file.size}</p>
                                                </div>
                                            </div>
                                            <button className="p-1.5 hover:bg-gray-200 rounded transition-colors">
                                                <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                                                </svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right Side Detail Panel */}
                        {selectedItem && (
                            <div className="fixed right-0 top-[57px] h-[calc(100vh-57px)] w-80 bg-white border-l border-gray-200 shadow-xl z-50 overflow-y-auto">
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-base font-semibold text-gray-900">Details</h3>
                                        <button
                                            onClick={() => setSelectedItem(null)}
                                            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                                        >
                                            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Preview */}
                                    <div className={`w-full h-40 ${getColorClass(selectedItem.color)} rounded-lg flex items-center justify-center mb-6`}>
                                        <span className="text-6xl">{selectedItem.icon}</span>
                                    </div>

                                    {/* File Info */}
                                    <div className="space-y-4">
                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Name</p>
                                            <p className="text-sm font-medium text-gray-900">{selectedItem.name}</p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Type</p>
                                            <p className="text-sm text-gray-900 capitalize">{selectedItem.type}</p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Size</p>
                                            <p className="text-sm text-gray-900">{selectedItem.size || selectedItem.items || 'N/A'}</p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Modified</p>
                                            <p className="text-sm text-gray-900">{selectedItem.modified}</p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Location</p>
                                            <p className="text-sm text-gray-900">My Drive</p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500 mb-1">Owner</p>
                                            <p className="text-sm text-gray-900">Naveen Dissanayaka</p>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="mt-6 space-y-2">
                                        <button className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                            </svg>
                                            Download
                                        </button>
                                        <button className="w-full px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                            </svg>
                                            Share
                                        </button>
                                        <button className="w-full px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                            </svg>
                                            Rename
                                        </button>
                                        <button className="w-full px-4 py-2.5 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                            Delete
                                        </button>
                                    </div>

                                    {/* Activity Section */}
                                    <div className="mt-6 pt-6 border-t border-gray-200">
                                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Activity</h4>
                                        <div className="space-y-3">
                                            <div className="flex gap-3">
                                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <span className="text-xs font-medium text-blue-600">ND</span>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-900">You created this {selectedItem.type}</p>
                                                    <p className="text-xs text-gray-500">{selectedItem.modified}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ProtectedRoute>
    );
}