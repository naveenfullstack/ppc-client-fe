"use client"

import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import ProtectedRoute from "@/shared/components/ProtectedRoute";

export default function Marketplace() {
    return (
        <ProtectedRoute>
            <div className="flex min-h-screen bg-gray-50 text-black">
            <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>
            <div className="w-full">
                <DefaultHeader />

                <div className="max-[769px]:p-4 p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-64px)]">

                    {/* Hero Search Section */}
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-gray-200 p-8">
                        <div className="max-w-3xl mx-auto text-center space-y-4">
                            <div className="inline-flex items-center px-3 py-1 bg-white rounded-full border border-gray-200">
                                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-2"></span>
                                <span className="text-xs font-medium text-gray-700">Finding apps</span>
                            </div>

                            <h2 className="text-3xl font-bold text-gray-900">
                                Create your business
                                <br />
                                <span className="text-blue-600">How they'll love.</span>
                            </h2>

                            <p className="text-sm text-gray-600">
                                Dropshipping, Print on demand (POD), Wholesale
                            </p>

                            <div className="relative max-w-2xl mx-auto">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search products, apps, and services..."
                                    className="w-full pl-10 pr-24 py-2.5 text-sm text-gray-900 placeholder-gray-400 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 transition-colors">
                                    Search
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-2">
                                <span className="text-xs text-gray-500">Popular:</span>
                                <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">E-Commerce</button>
                                <span className="text-gray-300">•</span>
                                <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">Print on Demand</button>
                                <span className="text-gray-300">•</span>
                                <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">Wholesale</button>
                            </div>
                        </div>
                    </div>

                    {/* Apps Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{/* Card One */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Two */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Three */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Four */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Five */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Six */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Seven */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>

                        {/* Card Eight */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                            <div className="flex gap-3">
                                <img className="w-12 h-12 rounded flex-shrink-0" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                                <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-sm text-gray-900 truncate">App Name</p>
                                    <p className="text-xs text-gray-500 mt-0.5">Free trial available</p>
                                    <p className="text-xs text-gray-600 mt-2 line-clamp-2">Put your products where people go to find ideas to try and buy</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </ProtectedRoute>
    );
}