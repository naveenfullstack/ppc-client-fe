"use client";

export default function AnalyticsTab() {
    const visitorsData = {
        today: [120, 180, 150, 220, 280, 240, 300, 350, 320, 380, 420, 400],
        yesterday: [100, 140, 130, 180, 200, 190, 220, 240, 230, 250, 280, 260]
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-min text-black">

                {/* Total Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Total Website visitors</div>
                    <div className="text-xl font-semibold text-gray-900">4,520,748</div>
                    <div className="text-xs text-red-600 mt-0.5">↓ 9.6%</div>
                </div>

                {/* Total Paid Visitors */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Paid Website Visitors</div>
                    <div className="text-xl font-semibold text-gray-900">187,598</div>
                    <div className="text-xs text-green-600 mt-0.5">↑ 2.6%</div>
                </div>

                {/* Repeat User Rate */}
                <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                    <div className="text-xs text-gray-500 mb-1">Repeat User rate</div>
                    <div className="text-xl font-semibold text-gray-900">0.43%</div>
                    <div className="text-xs text-green-600 mt-0.5">↑ 20.6%</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 auto-rows-min text-black">

                {/* Column 1 */}
                <div className="space-y-4">
                    {/* Visitors Over Time Chart */}
                    <div className="bg-white rounded p-3 border border-gray-200 h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">VISITORS OVER TIME</div>
                        <div className="h-24 relative">
                            <svg className="w-full h-full" viewBox="0 0 600 80">
                                {/* Grid lines */}
                                <line x1="0" y1="80" x2="600" y2="80" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="60" x2="600" y2="60" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="40" x2="600" y2="40" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="20" x2="600" y2="20" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="0" y1="0" x2="600" y2="0" stroke="#e5e7eb" strokeWidth="1" />

                                {/* Yesterday line (gray) */}
                                <polyline
                                    points={visitorsData.yesterday.map((val, i) => `${i * 50},${80 - (val / 500) * 80}`).join(' ')}
                                    fill="none"
                                    stroke="#9ca3af"
                                    strokeWidth="1.5"
                                />

                                {/* Today line (purple) */}
                                <polyline
                                    points={visitorsData.today.map((val, i) => `${i * 50},${80 - (val / 500) * 80}`).join(' ')}
                                    fill="none"
                                    stroke="#8b5cf6"
                                    strokeWidth="1.5"
                                />

                                {/* Today area fill */}
                                <polyline
                                    points={`0,80 ${visitorsData.today.map((val, i) => `${i * 50},${80 - (val / 500) * 80}`).join(' ')} ${11 * 50},80`}
                                    fill="url(#gradient)"
                                    opacity="0.15"
                                />

                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor="#8b5cf6" />
                                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                            </svg>
                        </div>
                        <div className="flex items-center justify-center gap-3 mt-2">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-gray-400 rounded-sm"></div>
                                <span className="text-xs text-gray-600">Yesterday</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-purple-600 rounded-sm"></div>
                                <span className="text-xs text-gray-600">Today</span>
                            </div>
                        </div>
                    </div>

                    {/* Online Store Visits by Traffic Source */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY TRAFFIC SOURCE</div>
                        <div className="space-y-1.5">
                            {[
                                { source: 'Direct', visits: '201', change: '↑ 5.8%' },
                                { source: 'Search', visits: '167', change: '↓ 3.2%' },
                                { source: 'Social', visits: '43', change: '↑ 2.2%' },
                                { source: 'Referrals', visits: '12', change: '↑ 4.8%' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.source}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.visits}</span>
                                        <span className={`${item.change.startsWith('↑') ? 'text-green-600' : 'text-red-600'}`}>{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Visits by Device Type */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY DEVICE TYPE</div>
                        <div className="space-y-1.5">
                            {[
                                { device: 'Desktop', visits: '267', change: '↑ 2.1%' },
                                { device: 'Mobile', visits: '184', change: '↑ 14.8%' },
                                { device: 'Tablet', visits: '0', change: '-' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.device}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.visits}</span>
                                        <span className={`${item.change === '-' ? 'text-gray-400' : item.change.startsWith('↑') ? 'text-green-600' : 'text-red-600'}`}>{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Column 2 */}
                <div className="space-y-4">
                    {/* Top Products */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TOP PRODUCTS BY UNITS SOLD</div>
                        <div className="space-y-1.5">
                            {[
                                { name: 'Wool shirt heavy', units: '644', change: '↑ 5.0%' },
                                { name: 'Complimentary', units: '380', change: '-' },
                                { name: 'Wool long sleeve', units: '314', change: '↑ 60.6%' },
                                { name: 'Wool socks', units: '45', change: '↑ 15.8%' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.name}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.units}</span>
                                        <span className={`${item.change === '-' ? 'text-gray-400' : item.change.startsWith('↑') ? 'text-green-600' : 'text-red-600'}`}>{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sales by Traffic Source */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">SALES BY TRAFFIC SOURCE</div>
                        <div className="space-y-1.5">
                            {[
                                { source: 'Direct', amount: '$82.99', change: '↑ 2.6%' },
                                { source: 'Search', amount: '$0', change: '-' },
                                { source: 'Social', amount: '$0', change: '-' },
                                { source: 'Referrals', amount: '$0', change: '-' },
                                { source: 'Email', amount: '$0', change: '-' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.source}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.amount}</span>
                                        <span className={`${item.change === '-' ? 'text-gray-400' : item.change.startsWith('↑') ? 'text-green-600' : 'text-red-600'}`}>{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Traffic By Social */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TRAFFIC BY SOCIAL</div>
                        <div className="space-y-1.5">
                            {[
                                { page: 'Facebook', visits: '14,234', change: '↑ 9.8%' },
                                { page: 'Twitter', visits: '14,124', change: '↑ 7.3%' },
                                { page: 'Instagram', visits: '14,093', change: '↑ 5.7%' },
                                { page: 'Pinterest', visits: '14,234', change: '↑ 14.9%' },
                                { page: 'Reddit', visits: '14,234', change: '↑ 14.9%' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.page}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.visits}</span>
                                        <span className="text-green-600">{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Column 3 */}
                <div className="space-y-4">
                    {/* Top Landing Pages */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">TOP LANDING PAGES BY VISITS</div>
                        <div className="space-y-1.5">
                            {[
                                { page: '/products/seasonal...', visits: '14,234', change: '↑ 9.8%' },
                                { page: '/homepage (default)...', visits: '14,124', change: '↑ 7.3%' },
                                { page: '/products/tech/landing', visits: '14,093', change: '↑ 5.7%' },
                                { page: '/collections/selling', visits: '14,234', change: '↑ 14.9%' },
                                { page: '/collections/selling', visits: '14,234', change: '↑ 14.9%' },
                                { page: '/collections/selling', visits: '14,234', change: '↑ 14.9%' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.page}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.visits}</span>
                                        <span className="text-green-600">{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Visits by Location */}
                    <div className="bg-white rounded p-3 border border-gray-200 flex flex-col h-fit">
                        <div className="text-xs font-medium text-gray-900 mb-2">WEBSITE VISITS BY LOCATION</div>
                        <div className="space-y-1.5">
                            {[
                                { country: 'United States', visits: '5,448', change: '↑ 9.8%' },
                                { country: 'Canada', visits: '928', change: '↑ 31.2%' },
                                { country: 'Germany', visits: '445', change: '↑ 15.9%' },
                                { country: 'Mexico', visits: '238', change: '↑ 15.9%' },
                                { country: 'France', visits: '99', change: '↑ 9.8%' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                                    <span className="text-gray-900">{item.country}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-gray-600">{item.visits}</span>
                                        <span className="text-green-600">{item.change}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
