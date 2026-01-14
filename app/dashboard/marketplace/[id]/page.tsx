"use client";

// Prevent static generation for this blocked route
export const dynamic = 'force-dynamic';

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function AppDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [showStickyHeader, setShowStickyHeader] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            // Show sticky header when scrolled past 200px
            setShowStickyHeader(window.scrollY > 200);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const mediaItems = [
        { type: 'video', src: 'https://www.youtube.com/embed/6nD1_OVQWhc' },
        { type: 'image', src: 'https://lh3.googleusercontent.com/COxitqgJr1sJnIDe8-jiKhxDx1FrYbtRHKJ9z_hELisAlapwE9LUPh6fcXIfb5vwpbMl4xl9H9TRFPc5NOO8Sb3VSgIBrfRYvW6cUA', alt: 'Preview 1' },
        { type: 'image', src: 'https://picsum.photos/400/225?random=1', alt: 'Preview 2' },
        { type: 'image', src: 'https://picsum.photos/400/225?random=2', alt: 'Preview 3' },
    ];

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % mediaItems.length);
    };

    const prevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
    };

    return (
        <DashboardLayout>
            <div className={`bg-white border-b border-gray-200 transition-transform duration-300 sticky top-0 z-10 w-full`}>
                <div className="max-w-6xl px-6 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/dashboard/marketplace"
                            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </Link>
                        <img
                            className="w-10 h-10 rounded flex-shrink-0"
                            src="https://lh3.googleusercontent.com/COxitqgJr1sJnIDe8-jiKhxDx1FrYbtRHKJ9z_hELisAlapwE9LUPh6fcXIfb5vwpbMl4xl9H9TRFPc5NOO8Sb3VSgIBrfRYvW6cUA"
                            alt="app-icon"
                        />
                        <div>
                            <h2 className="text-sm font-semibold text-gray-900">Google & YouTube</h2>
                            <p className="text-xs text-gray-600 flex items-center gap-1">
                                Free to install. Additional charges may apply.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={() => router.push(`/dashboard/marketplace/${params.id}/select-plan`)}
                        className="px-4 py-2 bg-primary hover:bg-primary/90 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                        Install
                    </button>
                </div>
            </div>

            <div className="max-w-6xl space-y-6 p-6">
                {/* Media Gallery */}
                <div className="bg-white rounded-lg">
                    {/* Mobile Slider (< 769px) */}
                    <div className="block lg:hidden">
                        <div className="relative overflow-hidden">
                            <div
                                className="flex transition-transform duration-500 ease-out"
                                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                            >
                                {mediaItems.map((item, index) => (
                                    <div key={index} className="w-full flex-shrink-0">
                                        <div className="rounded-lg overflow-hidden aspect-video bg-gray-100">
                                            {item.type === 'video' ? (
                                                <iframe
                                                    width="100%"
                                                    height="100%"
                                                    src={item.src}
                                                    title="YouTube video player"
                                                    frameBorder="0"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                                    allowFullScreen
                                                    className="w-full h-full"
                                                ></iframe>
                                            ) : (
                                                <img
                                                    src={item.src}
                                                    alt={item.alt}
                                                    className="w-full h-full object-cover"
                                                />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Navigation Buttons */}
                            <button
                                onClick={prevSlide}
                                className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-colors z-10"
                            >
                                <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={nextSlide}
                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white rounded-full p-2 shadow-lg transition-colors z-10"
                            >
                                <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Dots Indicator */}
                            <div className="flex justify-center gap-2 mt-3">
                                {mediaItems.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrentSlide(index)}
                                        className={`w-2 h-2 rounded-full transition-all duration-300 ${index === currentSlide ? 'bg-gray-900 w-4' : 'bg-gray-300'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Desktop Grid (>= 769px) */}
                    <div className="hidden lg:grid grid-cols-1 lg:grid-cols-[1fr_23.7%] gap-3">
                        {/* YouTube Video - Left Side */}
                        <div className="rounded-lg overflow-hidden aspect-video">
                            <iframe
                                width="100%"
                                height="100%"
                                src="https://www.youtube.com/embed/6nD1_OVQWhc"
                                title="YouTube video player"
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                className="w-full h-full"
                            ></iframe>
                        </div>

                        {/* Thumbnails - Right Side */}
                        <div className="flex flex-col gap-3">
                            <div className="bg-gray-100 rounded-lg aspect-video overflow-hidden">
                                <img
                                    src="https://lh3.googleusercontent.com/COxitqgJr1sJnIDe8-jiKhxDx1FrYbtRHKJ9z_hELisAlapwE9LUPh6fcXIfb5vwpbMl4xl9H9TRFPc5NOO8Sb3VSgIBrfRYvW6cUA"
                                    alt="Preview 1"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="bg-gray-100 rounded-lg aspect-video overflow-hidden">
                                <img
                                    src="https://picsum.photos/400/225?random=1"
                                    alt="Preview 2"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="bg-gray-100 rounded-lg aspect-video relative overflow-hidden">
                                <img
                                    src="https://picsum.photos/400/225?random=2"
                                    alt="Preview 3"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-black/40 bg-opacity-50 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm font-medium">+ 2 more</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Description */}
                <div className="bg-white rounded-lg p-4">
                    <p className="text-sm text-gray-700 leading-relaxed">
                        Access the best of Google and YouTube, right from Shopify. Sync your products, deals, and shipping to Merchant Center to turn shoppers into customers. Drive sales with Performance Max ads across properties like Search and YouTube, and unlock insights with Google Analytics. Tap into Google's AI-powered tools like Product Studio to create performance images and Google Automated Discounts to optimize your profits.
                    </p>
                </div>

                {/* App Features */}
                <div className="bg-white rounded-lg p-4">
                    <h2 className="text-base font-semibold text-gray-900 mb-3">App Features</h2>
                    <ul className="space-y-2">
                        <li className="flex items-start gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span>Bring your brand to life with video, custom headers, and enhanced branding</span>
                        </li>
                        <li className="flex items-start gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span>Add collections, subscriptions, and offers—just like your online store</span>
                        </li>
                        <li className="flex items-start gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span>Let customers check out right on Shop or send them to your online store</span>
                        </li>
                        <li className="flex items-start gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span>Increase conversions with Shop Pay and frictionless 1-tap checkout</span>
                        </li>
                        <li className="flex items-start gap-2 text-sm text-gray-700">
                            <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            <span>Reduce abandoned carts with automatic push notifications</span>
                        </li>
                    </ul>
                </div>

                {/* Pricing */}
                <div className="bg-white rounded-lg p-4">
                    <h2 className="text-base font-semibold text-gray-900 mb-3">Pricing</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Free Plan */}
                        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                            <p className="text-xs text-gray-600 mb-1">Free</p>
                            <p className="text-xl font-bold text-gray-900 mb-3">Free to install</p>
                            <p className="text-xs text-gray-600 mb-4">Products and shipping costs are listed only when a sale is made in your store.</p>
                            <ul className="space-y-2">
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Unlimited number of product listings</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Product Created</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Manual order creation</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>24/7 premium support</span>
                                </li>
                            </ul>
                        </div>

                        {/* Premium Plan */}
                        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                            <p className="text-xs text-gray-600 mb-1">Premium</p>
                            <p className="text-xl font-bold text-gray-900 mb-1">
                                $29 <span className="text-xs font-normal text-gray-600">/ month</span>
                            </p>
                            <p className="text-xs text-gray-600 mb-4">or $300.00/year and save 14%</p>
                            <p className="text-xs text-gray-600 mb-4">Additional listing costs are billed only when a sale is made in your store</p>
                            <ul className="space-y-2">
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>All free plan features</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>10 online stores</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Sell across help desk</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Up to 15% DISCOUNT on all products</span>
                                </li>
                                <li className="flex items-start gap-2 text-xs text-gray-700">
                                    <svg className="w-3.5 h-3.5 text-green-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Additional 14% off with a yearly plan</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Required Apps */}
                <div className="bg-white rounded-lg p-4">
                    <h2 className="text-base font-semibold text-gray-900 mb-3">Required Apps</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Required App 1 */}
                        <div className="bg-gray-50 rounded-lg p-3 flex gap-3">
                            <div className="w-12 h-12 bg-orange-500 rounded flex-shrink-0 flex items-center justify-center">
                                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M13 7H7v6h6V7z" />
                                </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm text-gray-900 truncate">CJdropshipping: Much Faster</p>
                                <p className="text-xs text-gray-600 flex items-center gap-1 mt-0.5">
                                    <svg className="w-3.5 h-3.5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    4.9 (9,801) • Free trial available
                                </p>
                                <p className="text-xs text-gray-600 mt-1.5 line-clamp-1">You Sell - We source and ship for you!</p>
                            </div>
                        </div>

                        {/* Required App 2 */}
                        <div className="bg-gray-50 rounded-lg p-3 flex gap-3">
                            <div className="w-12 h-12 bg-gray-900 rounded flex-shrink-0 flex items-center justify-center">
                                <span className="text-white text-sm font-bold">DS</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm text-gray-900 truncate">Auto DS: AI Dropshipping & POD</p>
                                <p className="text-xs text-gray-600 flex items-center gap-1 mt-0.5">
                                    <svg className="w-3.5 h-3.5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    4.9 (6,105) • Free trial available
                                </p>
                                <p className="text-xs text-gray-600 mt-1.5 line-clamp-1">Find dropshipping products from the best global drop suppliers</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
