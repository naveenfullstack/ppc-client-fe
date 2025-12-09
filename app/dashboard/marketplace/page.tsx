"use client"

import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";

export default function Marketplace() {
    return (
        <div className="flex min-h-screen bg-white text-black">
            <div className="min-[769px]:flex hidden w-full max-w-[250px]"><DefaultSideMenu /></div>
            <div className="w-full">
                <DefaultHeader />

                <div className="relative bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 overflow-hidden max-h-[400px]">
                    {/* Background decorative elements */}
                    <div className="absolute inset-0 overflow-hidden">
                        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
                        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
                        <div className="absolute top-40 left-1/2 w-80 h-80 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
                    </div>

                    {/* Content */}
                    <div className="relative max-w-4xl mx-auto px-4 py-12">
                        <div className="text-center space-y-4">
                            {/* Badge */}
                            <div className="inline-flex items-center px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-sm border border-gray-100">
                                <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></span>
                                <span className="text-sm font-medium text-gray-700">Finding apps</span>
                            </div>

                            {/* Main heading */}
                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
                                Create your business
                                <br />
                                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                                    How they'll love.
                                </span>
                            </h1>

                            {/* Subtitle */}
                            <p className="text-base text-gray-600 max-w-2xl mx-auto">
                                Dropshipping, Print on demand (POD), Wholesale
                            </p>

                            {/* Search bar */}
                            <div className="max-w-2xl mx-auto mt-6">
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                        <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search products, apps, and services..."
                                        className="w-full pl-12 pr-4 py-3 text-gray-900 placeholder-gray-500 bg-white border border-gray-200 rounded-2xl shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                                    />
                                    <button className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md">
                                        Search
                                    </button>
                                </div>
                            </div>

                            {/* Quick links */}
                            <div className="flex flex-wrap justify-center gap-2 pt-3">
                                <span className="text-sm text-gray-500">Popular:</span>
                                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">E - Commerce</button>
                                <span className="text-gray-300">•</span>
                                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">Print on Demand</button>
                                <span className="text-gray-300">•</span>
                                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">Wholesale</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid max-w-[1600px] max-[1600px]:px-4 mx-auto grid-cols-4 max-[1600px]:mt-8 mt-8 gap-8 min-[1080px]:max-[1600px]:grid-cols-3 min-[400px]:max-[1080px]:grid-cols-2 max-[550px]:grid-cols-1">

                    {/* Card One */}
                    <div className="flex gap-4">
                        <img className="w-12 h-12" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                        <div className="space-y-1">
                            <p className="font-medium text-sm">App Name</p>
                            <p className="text-xs text-gray-500">Free trial available</p>
                            <p className="text-xs text-gray-500">Put your products where people go to find ideas to try and buy</p>
                        </div>
                    </div>

                    {/* Card Two */}
                    <div className="flex gap-4">
                        <img className="w-12 h-12" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                        <div className="space-y-1">
                            <p className="font-medium text-sm">App Name</p>
                            <p className="text-xs text-gray-500">Free trial available</p>
                            <p className="text-xs text-gray-500">Put your products where people go to find ideas to try and buy</p>
                        </div>
                    </div>

                    {/* Card Three */}
                    <div className="flex gap-4">
                        <img className="w-12 h-12" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                        <div className="space-y-1">
                            <p className="font-medium text-sm">App Name</p>
                            <p className="text-xs text-gray-500">Free trial available</p>
                            <p className="text-xs text-gray-500">Put your products where people go to find ideas to try and buy</p>
                        </div>
                    </div>

                    {/* Card Four */}
                    <div className="flex gap-4">
                        <img className="w-12 h-12" src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/App_Store_%28iOS%29.svg/512px-App_Store_%28iOS%29.svg.png" alt="app-icon" />
                        <div className="space-y-1">
                            <p className="font-medium text-sm">App Name</p>
                            <p className="text-xs text-gray-500">Free trial available</p>
                            <p className="text-xs text-gray-500">Put your products where people go to find ideas to try and buy</p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}