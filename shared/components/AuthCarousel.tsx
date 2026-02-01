"use client";

import { useState, useEffect } from "react";

export default function AuthCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [direction, setDirection] = useState<'left' | 'right'>('right');

  // Auto-switch slides every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setIsAnimating(true);
      setDirection('right');
      setTimeout(() => {
        setCurrentSlide((prev) => (prev + 1) % 3);
        setIsAnimating(false);
      }, 400);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const slides = [
    {
      title: "Turn your ideas into reality.",
      subtitle: "Consistent quality and experience across all platforms and devices.",
      layout: "chart-focused"
    },
    {
      title: "All-in-one business solution.",
      subtitle: "Manage inventory, bookings, and sales from one powerful dashboard.",
      layout: "grid-cards"
    },
    {
      title: "Grow your business faster.",
      subtitle: "Powerful analytics and insights to help you make better decisions.",
      layout: "stats-dashboard"
    }
  ];

  return (
    <>
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            height: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes slideOutLeft {
          from {
            opacity: 1;
            transform: translateX(0);
          }
          to {
            opacity: 0;
            transform: translateX(-100px);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(100px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes slideOutRight {
          from {
            opacity: 1;
            transform: translateX(0);
          }
          to {
            opacity: 0;
            transform: translateX(100px);
          }
        }

        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-100px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.8s ease-out forwards;
        }

        .animate-slideUp {
          animation: slideUp 0.8s ease-out forwards;
        }

        .slide-transition-enter-right {
          animation: slideInRight 0.5s ease-out forwards;
        }

        .slide-transition-exit-left {
          animation: slideOutLeft 0.4s ease-in forwards;
        }

        .slide-transition-enter-left {
          animation: slideInLeft 0.5s ease-out forwards;
        }

        .slide-transition-exit-right {
          animation: slideOutRight 0.4s ease-in forwards;
        }
      `}</style>
      <div className="max-[1100px]:hidden w-full bg-gradient-to-t from-blue-600 via-indigo-600 to-purple-600 relative overflow-hidden flex items-center justify-center p-12">
        {/* Decorative circles */}
        <div className="absolute top-10 right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 left-10 w-60 h-60 bg-white/10 rounded-full blur-3xl"></div>

        <div className="relative z-10 w-full max-w-xl">
          <div className="space-y-8">
            <div className={`text-center space-y-3 ${isAnimating
              ? direction === 'right' ? 'slide-transition-exit-left' : 'slide-transition-exit-right'
              : direction === 'right' ? 'slide-transition-enter-right' : 'slide-transition-enter-left'
              }`}>
              <h1 className="text-white font-bold text-4xl leading-tight">
                {slides[currentSlide].title}
              </h1>
              <p className="text-white/80 text-sm max-w-md mx-auto">
                {slides[currentSlide].subtitle}
              </p>
            </div>

            <div className={`space-y-4 ${isAnimating
              ? direction === 'right' ? 'slide-transition-exit-left' : 'slide-transition-exit-right'
              : direction === 'right' ? 'slide-transition-enter-right' : 'slide-transition-enter-left'
              }`}>
              {/* Layout 1: Chart Focused with Bar Graph */}
              {slides[currentSlide].layout === 'chart-focused' && (
                <>
                  <div className="bg-white rounded-2xl p-6 shadow-xl">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="text-gray-500 text-xs font-medium">Conversion Rate</p>
                        <p className="text-3xl font-bold text-gray-900">3.24%</p>
                      </div>
                      <div className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                        <span>+13.7%</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex items-end gap-1 h-20">
                      {[45, 52, 38, 60, 48, 70, 55, 65, 58, 75, 68, 80].map((height, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-gradient-to-t from-green-400 to-green-500 rounded-sm transition-all hover:opacity-80"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/95 backdrop-blur rounded-xl p-4 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-gray-500 text-xs font-medium">💬 Traffic</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">45.2K</p>
                      <p className="text-xs text-blue-600 font-medium">this month</p>
                    </div>
                    <div className="bg-white/95 backdrop-blur rounded-xl p-4 shadow-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-gray-500 text-xs font-medium">⚡ Engaged</p>
                      </div>
                      <p className="text-2xl font-bold text-gray-900">89%</p>
                      <p className="text-xs text-pink-600 font-medium">+12% up</p>
                    </div>
                  </div>
                </>
              )}

              {/* Layout 2: Grid Cards with Progress Circles */}
              {slides[currentSlide].layout === 'grid-cards' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 bg-gradient-to-br from-white to-purple-50 rounded-2xl p-6 shadow-xl">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-500 text-xs font-medium mb-1">📊 Total Revenue</p>
                        <p className="text-3xl font-bold text-gray-900">$24,780</p>
                        <p className="text-xs text-purple-600 font-medium mt-1">↑ +18.2% this month</p>
                      </div>
                      <div className="relative w-20 h-20">
                        <svg className="transform -rotate-90 w-20 h-20">
                          <circle cx="40" cy="40" r="32" stroke="#e5e7eb" strokeWidth="6" fill="none" />
                          <circle cx="40" cy="40" r="32" stroke="#8b5cf6" strokeWidth="6" fill="none" strokeDasharray="201" strokeDashoffset="50" strokeLinecap="round" />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-purple-600">75%</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-5 shadow-lg border-l-4 border-green-500">
                    <p className="text-gray-500 text-xs font-medium mb-2">📅 Bookings Today</p>
                    <p className="text-3xl font-bold text-gray-900">47</p>
                    <p className="text-xs text-green-600 font-medium mt-1">↑ +23% from yesterday</p>
                  </div>
                  <div className="bg-white rounded-xl p-5 shadow-lg border-l-4 border-blue-500">
                    <p className="text-gray-500 text-xs font-medium mb-2">💰 Avg. Order</p>
                    <p className="text-3xl font-bold text-gray-900">$142</p>
                    <p className="text-xs text-blue-600 font-medium mt-1">↑ +5.8% this week</p>
                  </div>
                </div>
              )}

              {/* Layout 3: Stats Dashboard with Mini Charts */}
              {slides[currentSlide].layout === 'stats-dashboard' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-2xl p-5 shadow-xl">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-gray-500 text-xs font-medium">Conversion Rate</p>
                        <p className="text-3xl font-bold text-gray-900">3.24%</p>
                      </div>
                      <div className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                        <span>+13.7%</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex gap-1 h-12">
                      {[45, 52, 38, 60, 48, 70, 55, 65, 58, 75, 68, 80].map((height, i) => (
                        <div
                          key={i}
                          className="flex-1 bg-gradient-to-t from-green-400 to-green-500 rounded-sm"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 shadow-lg text-white">
                      <p className="text-xs opacity-90 mb-1">💬 Traffic</p>
                      <p className="text-2xl font-bold">45.2K</p>
                      <p className="text-xs opacity-75">this month</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 shadow-lg text-white">
                      <p className="text-xs opacity-90 mb-1">⚡ Active</p>
                      <p className="text-2xl font-bold">1,847</p>
                      <p className="text-xs opacity-75">Right now</p>
                    </div>
                    <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl p-4 shadow-lg text-white">
                      <p className="text-xs opacity-90 mb-1">🎯 Engaged</p>
                      <p className="text-2xl font-bold">89%</p>
                      <p className="text-xs opacity-75">+12% up</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-center gap-2 pt-4">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    if (idx !== currentSlide) {
                      setIsAnimating(true);
                      setDirection(idx > currentSlide ? 'right' : 'left');
                      setTimeout(() => {
                        setCurrentSlide(idx);
                        setIsAnimating(false);
                      }, 400);
                    }
                  }}
                  className={`h-2 rounded-full transition-all duration-500 ease-in-out transform hover:scale-125 ${idx === currentSlide ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
                    }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
