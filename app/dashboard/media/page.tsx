"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef } from "react";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { uploadToS3, validateFile } from "@/shared/utils/s3UploadClient";
import { getUser } from "@/shared/utils/auth";
import Cookies from "js-cookie";

export default function Media() {
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [currentFolder, setCurrentFolder] = useState<number | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // All files with parent folder reference (null = root)
    const allFiles = [
        { id: 1, type: 'Folder', name: 'Client Assets', created: 'Jan 10, 2026', size: '24 items', parentId: null },
        { id: 2, type: 'Folder', name: 'Marketing Materials', created: 'Jan 15, 2026', size: '15 items', parentId: null },
        { id: 3, type: 'PDF', name: 'Project Proposal 2024.pdf', created: 'Jan 17, 2026', size: '2.4 MB', parentId: null },
        { id: 4, type: 'Image', name: 'Product_Image_001.jpg', created: 'Jan 16, 2026', size: '5.8 MB', parentId: null },
        { id: 5, type: 'Video', name: 'Marketing_Video_Final.mp4', created: 'Jan 14, 2026', size: '45.2 MB', parentId: null },
        { id: 6, type: 'Excel', name: 'Sales_Report_Q4.xlsx', created: 'Jan 12, 2026', size: '1.2 MB', parentId: null },
        { id: 7, type: 'Document', name: 'Meeting_Notes.docx', created: 'Jan 10, 2026', size: '856 KB', parentId: null },
        { id: 8, type: 'Image', name: 'Banner_Design_v2.png', created: 'Jan 10, 2026', size: '3.4 MB', parentId: null },
        { id: 9, type: 'Folder', name: 'Design Assets', created: 'Jan 3, 2026', size: '42 items', parentId: null },
        { id: 10, type: 'PowerPoint', name: 'Q4_Presentation.pptx', created: 'Jan 3, 2026', size: '12.5 MB', parentId: null },
        // Files inside Client Assets (id: 1)
        { id: 11, type: 'Image', name: 'Client_Logo.png', created: 'Jan 9, 2026', size: '1.2 MB', parentId: 1 },
        { id: 12, type: 'PDF', name: 'Contract_2024.pdf', created: 'Jan 8, 2026', size: '3.5 MB', parentId: 1 },
        { id: 13, type: 'Document', name: 'Requirements.docx', created: 'Jan 7, 2026', size: '654 KB', parentId: 1 },
        // Files inside Marketing Materials (id: 2)
        { id: 14, type: 'Image', name: 'Campaign_Banner.jpg', created: 'Jan 15, 2026', size: '4.2 MB', parentId: 2 },
        { id: 15, type: 'Video', name: 'Promo_Video.mp4', created: 'Jan 14, 2026', size: '89.5 MB', parentId: 2 },
        // Files inside Design Assets (id: 9)
        { id: 16, type: 'Image', name: 'UI_Mockup.fig', created: 'Jan 3, 2026', size: '2.8 MB', parentId: 9 },
        { id: 17, type: 'Image', name: 'Brand_Guidelines.pdf', created: 'Jan 2, 2026', size: '5.1 MB', parentId: 9 },
    ];

    // Get current folder name for breadcrumb
    const getCurrentFolderName = () => {
        if (currentFolder === null) return null;
        const folder = allFiles.find(f => f.id === currentFolder);
        return folder?.name || null;
    };

    // Filter files based on current folder
    const files = allFiles.filter(file => file.parentId === currentFolder);

    const filteredFiles = files.filter(file =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const folders = filteredFiles.filter(file => file.type === 'Folder');
    const assets = filteredFiles.filter(file => file.type !== 'Folder');

    const handleFolderClick = (folderId: number) => {
        setCurrentFolder(folderId);
    };

    const handleBreadcrumbClick = (folderId: number | null) => {
        setCurrentFolder(folderId);
    };

    const handleUploadClick = () => {
        if (!uploading) {
            fileInputRef.current?.click();
        }
    };

    const handleCancelUpload = () => {
        setUploading(false);
        setUploadProgress(0);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file
        const validation = validateFile(file);
        if (!validation.valid) {
            alert(validation.error || "Invalid file");
            return;
        }

        // Get user info from cookie
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        // Get active workspace from cookie
        let workspaceId = 'default-workspace';
        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (workspaceCookie) {
                const workspaceData = JSON.parse(workspaceCookie);
                workspaceId = workspaceData.workspaceId || 'default-workspace';
            }
        } catch (e) {
            console.error('Failed to parse workspace cookie:', e);
        }

        setUploading(true);
        setUploadProgress(0);

        try {
            const result = await uploadToS3(file, {
                useClientBucket: true,
                workspaceId: workspaceId,
                folderId: currentFolder?.toString() || null,
                onProgress: (progress) => {
                    setUploadProgress(progress);
                },
                onError: (error) => {
                    console.error('Upload error:', error);
                    alert(error.message || 'Upload failed');
                    setUploading(false);
                    setUploadProgress(0);
                },
                onSuccess: (assetId, s3Url) => {
                    console.log('Upload successful!');
                    console.log('Asset ID:', assetId);
                    console.log('S3 URL:', s3Url);
                    console.log('Uploaded to folder:', currentFolder || 'root');
                    console.log('Workspace ID:', workspaceId);
                    console.log('User ID:', userId);

                    // Here you would typically:
                    // 1. Save the file info to your database
                    // 2. Refresh the file list
                    // 3. Show success message

                    setTimeout(() => {
                        setUploading(false);
                        setUploadProgress(0);
                        // Reset file input
                        if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                        }
                    }, 1000);
                }
            });

            if (!result.success) {
                alert(result.error || 'Upload failed');
                setUploading(false);
                setUploadProgress(0);
            }
        } catch (error: any) {
            console.error('Upload error:', error);
            alert(error.message || 'Upload failed');
            setUploading(false);
            setUploadProgress(0);
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-semibold text-gray-900">Media</h1>
                    <p className="text-sm text-gray-600 mt-1">Manage and organize your files</p>
                </div>

                {/* Breadcrumb Navigation */}
                {currentFolder !== null && (
                    <div className="mb-4 flex items-center gap-2 text-sm">
                        <button
                            onClick={() => handleBreadcrumbClick(null)}
                            className="text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Home
                        </button>
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                        <span className="text-gray-900 font-medium">{getCurrentFolderName()}</span>
                    </div>
                )}

                {/* Storage Summary */}
                <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div>
                            <p className="text-xs text-gray-500">Storage Used</p>
                            <p className="text-lg font-semibold text-gray-900">250 GB <span className="text-sm font-normal text-gray-500">of 500 GB</span></p>
                        </div>
                        <div className="h-8 w-px bg-gray-200"></div>
                        <div className="flex items-center gap-4 text-xs text-gray-600">
                            <span><span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1"></span>Images: 45.8 GB</span>
                            <span><span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-1"></span>Videos: 128 GB</span>
                            <span><span className="inline-block w-2 h-2 rounded-full bg-orange-500 mr-1"></span>Documents: 76.2 GB</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button className="px-3 py-1.5 bg-white border border-gray-300 text-gray-800 rounded text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-1.5">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                            </svg>
                            Create Folder
                        </button>
                        {uploading ? (
                            <div className="flex items-center gap-2">
                                <button
                                    disabled
                                    className="px-3 py-1.5 bg-primary text-white rounded text-sm font-medium opacity-75 cursor-not-allowed flex items-center gap-1.5"
                                >
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Uploading {uploadProgress}%
                                </button>
                                <button
                                    onClick={handleCancelUpload}
                                    className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                                    title="Cancel upload"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={handleUploadClick}
                                className="px-3 py-1.5 bg-primary text-white rounded text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                Upload File
                            </button>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                        />
                    </div>
                </div>

                {/* Search and Actions */}
                <div className="bg-white border border-gray-200 rounded-lg mb-6">
                    <div className=" pr-4 py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1">
                            {currentFolder !== null && (
                                <button
                                    onClick={() => handleBreadcrumbClick(null)}
                                    className="p-2 ml-2 mr-[-18px] hover:bg-gray-100 rounded-lg transition-colors"
                                    title="Go back"
                                >
                                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                            )}
                            <div className="relative flex-1 max-w-md">
                                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search files..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-1.5 text-sm border-0 focus:outline-none focus:ring-0"
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center bg-gray-100 rounded p-0.5">
                                <button
                                    onClick={() => setViewMode("list")}
                                    className={`p-1.5 rounded transition-colors ${viewMode === "list" ? "bg-white shadow-sm" : "hover:bg-gray-200"}`}
                                    title="List view"
                                >
                                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                </button>
                                <button
                                    onClick={() => setViewMode("grid")}
                                    className={`p-1.5 rounded transition-colors ${viewMode === "grid" ? "bg-white shadow-sm" : "hover:bg-gray-200"}`}
                                    title="Grid view"
                                >
                                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* List View */}
                    {viewMode === "list" && (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 border-y border-gray-200">
                                    <tr>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Name</th>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Type</th>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Size</th>
                                        <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Created</th>
                                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-600">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {folders.length > 0 && (
                                        <tr className="bg-gray-50">
                                            <td colSpan={5} className="px-4 py-2">
                                                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Folders</span>
                                            </td>
                                        </tr>
                                    )}
                                    {folders.map((file) => (
                                        <tr key={file.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <FileIcon type={file.type} />
                                                    <button
                                                        onClick={() => handleFolderClick(file.id)}
                                                        className="text-sm text-gray-900 hover:text-blue-600 transition-colors text-left"
                                                    >
                                                        {file.name}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.type}</td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.size}</td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.created}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors">
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {assets.length > 0 && (
                                        <tr className="bg-gray-50">
                                            <td colSpan={5} className="px-4 py-2">
                                                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Files</span>
                                            </td>
                                        </tr>
                                    )}
                                    {assets.map((file) => (
                                        <tr key={file.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <FileIcon type={file.type} />
                                                    <span className="text-sm text-gray-900">{file.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.type}</td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.size}</td>
                                            <td className="px-4 py-3 text-sm text-gray-600">{file.created}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors">
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Grid View */}
                    {viewMode === "grid" && (
                        <div className="p-4">
                            {folders.length > 0 && (
                                <>
                                    <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Folders</h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7 gap-4 mb-6">
                                        {folders.map((file) => (
                                            <div
                                                key={file.id}
                                                onClick={() => handleFolderClick(file.id)}
                                                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group relative cursor-pointer"
                                            >
                                                <div className="flex flex-col items-center">
                                                    <div className="mb-3">
                                                        <FileIcon type={file.type} size="medium" />
                                                    </div>
                                                    <p className="text-sm font-medium text-gray-900 text-center truncate w-full mb-1">
                                                        {file.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500 mb-3">{file.size}</p>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                // Delete logic here
                                                            }}
                                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            title="Delete"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                            {assets.length > 0 && (
                                <>
                                    <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Files</h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7 gap-4">
                                        {assets.map((file) => (
                                            <div
                                                key={file.id}
                                                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group relative"
                                            >
                                                <div className="flex flex-col items-center">
                                                    <div className="mb-3">
                                                        <FileIcon type={file.type} size="medium" />
                                                    </div>
                                                    <p className="text-sm font-medium text-gray-900 text-center truncate w-full mb-1">
                                                        {file.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500 mb-3">{file.size}</p>
                                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button
                                                            onClick={() => {
                                                                // Delete logic here
                                                            }}
                                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            title="Delete"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

        </DashboardLayout>
    );
}

function FileIcon({ type, size = "small" }: { type: string; size?: "small" | "medium" | "large" }) {
    const iconClass = size === "large" ? "w-20 h-20" : size === "medium" ? "w-12 h-12" : "w-5 h-5";

    switch (type) {
        case 'Folder':
            return (
                <svg className={`${iconClass} text-yellow-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                </svg>
            );
        case 'Image':
            return (
                <svg className={`${iconClass} text-green-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
            );
        case 'Video':
            return (
                <svg className={`${iconClass} text-purple-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                </svg>
            );
        case 'PDF':
            return (
                <svg className={`${iconClass} text-red-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
            );
        default:
            return (
                <svg className={`${iconClass} text-gray-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
            );
    }
}
