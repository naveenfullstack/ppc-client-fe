"use client";

export default function FinanceSkeleton() {
  return (
    <div className="p-4 pt-12 w-[100%] mx-auto max-w-[1400px] space-y-10 animate-pulse">
      {/* Balance Section */}
      <div className="space-y-4">
        <div className="h-24 w-64 bg-gray-200 rounded"></div>
        <div className="h-6 w-32 bg-gray-200 rounded"></div>
      </div>

      {/* Quick Access Section */}
      <div className="space-y-6">
        <div className="h-5 w-24 bg-gray-200 rounded"></div>
        <div className="flex flex-wrap items-center gap-16">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="w-fit space-y-2">
              <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto"></div>
              <div className="h-4 w-20 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>

      {/* Business Performance Section */}
      <div className="space-y-6">
        <div>
          <div className="h-5 w-32 bg-gray-200 rounded mb-2"></div>
          <div className="h-4 w-48 bg-gray-200 rounded"></div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="border rounded-lg border-gray-300 p-4 space-y-3 bg-white"
            >
              <div className="h-5 w-24 bg-gray-200 rounded"></div>
              <div className="flex justify-between items-center">
                <div className="h-6 w-32 bg-gray-200 rounded"></div>
                <div className="h-5 w-12 bg-gray-200 rounded"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Chart Card */}
        <div className="bg-white border border-gray-300 rounded-lg p-6">
          <div className="space-y-4">
            {/* Chart Legend Skeleton */}
            <div className="flex justify-center gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-gray-200 rounded-full"></div>
                  <div className="h-4 w-16 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>

            {/* Chart Area Skeleton */}
            <div
              style={{ height: 350 }}
              className="flex items-end justify-between gap-2 px-4"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 flex flex-col items-center gap-2"
                >
                  <div
                    className="w-full bg-gray-200 rounded"
                    style={{ height: `${Math.random() * 60 + 40}%` }}
                  ></div>
                  <div className="h-3 w-8 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
