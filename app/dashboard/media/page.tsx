"use client";

import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";

export default function Media() {
    return (
        <div className="flex min-h-screen bg-white text-black overflow-hidden">
            <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>
            <div className="w-full">
                <DefaultHeader />

                <div className="h-full bg-gray-50">
                    {/* Header Section */}
                    <div className="bg-white border-b border-gray-200">
                        <div className="mx-auto p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Search in Drive"
                                            className="w-96 pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                                        />
                                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        </svg>
                                    </button>
                                    <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </button>
                                    <button className="px-4 py-2 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        New
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="mx-auto p-4">
                        {/* Files Section */}
                        <div className="overflow-y-auto max-h-[calc(100vh-200px)]">

                            {/* Files List */}
                            <div className="bg-white rounded-lg border border-gray-200">
                                {/* Folder Item 1 */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-orange-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Client Assets</p>
                                            <p className="text-xs text-gray-500">Modified last week • 24 items</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Folder Item 2 */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-orange-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Marketing Materials</p>
                                            <p className="text-xs text-gray-500">Modified 2 days ago • 15 items</p>
                                        </div>
                                    </div>
                                </div>

                                {/* PDF File */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-blue-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Project Proposal 2024.pdf</p>
                                            <p className="text-xs text-gray-500">Modified 2 hours ago • 2.4 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Image File 1 */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-green-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Product_Image_001.jpg</p>
                                            <p className="text-xs text-gray-500">Modified yesterday • 5.8 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Video File */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-purple-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Marketing_Video_Final.mp4</p>
                                            <p className="text-xs text-gray-500">Modified 3 days ago • 45.2 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Excel/Spreadsheet File */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-emerald-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Sales_Report_Q4.xlsx</p>
                                            <p className="text-xs text-gray-500">Modified 5 days ago • 1.2 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Word Document */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-sky-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-sky-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Meeting_Notes.docx</p>
                                            <p className="text-xs text-gray-500">Modified 1 week ago • 856 KB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Image File 2 */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-green-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Banner_Design_v2.png</p>
                                            <p className="text-xs text-gray-500">Modified 1 week ago • 3.4 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Folder Item 3 */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-orange-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Design Assets</p>
                                            <p className="text-xs text-gray-500">Modified 2 weeks ago • 42 items</p>
                                        </div>
                                    </div>
                                </div>

                                {/* PowerPoint/Presentation File */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer border-b border-gray-200">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-red-50 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Q4_Presentation.pptx</p>
                                            <p className="text-xs text-gray-500">Modified 2 weeks ago • 12.5 MB</p>
                                        </div>
                                    </div>
                                </div>

                                {/* ZIP Archive */}
                                <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center flex-shrink-0">
                                            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                            </svg>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900">Project_Archive.zip</p>
                                            <p className="text-xs text-gray-500">Modified 3 weeks ago • 156 MB</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}