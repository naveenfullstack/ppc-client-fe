"use client";

import Link from "next/link";

export default function WebsiteHeader() {
    return (
        <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200" role="navigation" aria-label="Main navigation">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-14">
                    <div className="flex items-center min-[360px]:space-x-4">
                        <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/`}>
                            <img src="/images/logo/Logo.svg" alt="Pepcut - All-in-One Business Platform Logo" className="h-9 w-auto cursor-pointer max-[360px]:hidden" width="150" height="36" />
                        </Link>

                        <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/`}>
                            <img src="/images/logo/fav-fav.png" alt="Pepcut - All-in-One Business Platform Logo" className="h-9 w-auto cursor-pointer min-[360px]:hidden" width="150" height="36" />
                        </Link>
                        <div className="hidden md:flex items-center space-x-6">
                            <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/#features`} className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">Features</Link>
                            <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/#pricing`} className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">Pricing</Link>
                            <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/#faq`} className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors">FAQ</Link>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/auth`}>
                            <button className="px-3 sm:px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
                                Log In
                            </button>
                        </Link>
                        <Link href={`${process.env.NEXT_PUBLIC_BASE_URL}/auth?page=signup`}>
                            <button className="px-3 sm:px-4 py-2 bg-white text-gray-900 text-sm rounded-lg font-medium hover:bg-gray-50 transition-all border border-gray-300">
                                Sign Up
                            </button>
                        </Link>
                    </div>
                </div>
            </div>
        </nav>
    );
}

