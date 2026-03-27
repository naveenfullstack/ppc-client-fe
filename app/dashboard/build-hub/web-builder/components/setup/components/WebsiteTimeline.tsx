interface WebsiteTimelineProps {
    expectedDate: string;
    setExpectedDate: (value: string) => void;
    budget: string;
    setBudget: (value: string) => void;
    noBudget: boolean;
    setNoBudget: (value: boolean) => void;
    priority: "low" | "medium" | "high";
    setPriority: (value: "low" | "medium" | "high") => void;
}

export default function WebsiteTimeline({
    expectedDate,
    setExpectedDate,
    budget,
    setBudget,
    noBudget,
    setNoBudget,
    priority,
    setPriority,
}: WebsiteTimelineProps) {
    return (
        <div className="space-y-5 animate-fadeIn">
            <div className="bg-blue-50 rounded-md p-3 border border-blue-100">
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">🎯</span>
                    <h3 className="text-sm font-medium text-gray-900">Great choice! Let's plan the launch</h3>
                </div>
                <p className="text-xs text-gray-600">This helps us prioritize and deliver on time</p>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    When do you want to launch? (optional) 🚀
                </label>
                <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    min={new Date().toISOString().split('T')[0]}
                />
                <p className="mt-1 text-xs text-gray-500">Pick your ideal date - we'll work backwards from there</p>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    What's your budget? 💰
                </label>
                <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-500 text-sm">$</span>
                    <input
                        type="number"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder="5,000"
                        disabled={noBudget}
                        className="w-full pl-7 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-400"
                    />
                </div>
                <label className="flex items-center gap-2 mt-2 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={noBudget}
                        onChange={(e) => setNoBudget(e.target.checked)}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-600 group-hover:text-gray-800">I'll decide on budget later</span>
                </label>
            </div>

            <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    How urgent is this? ⚡
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                    {[
                        { value: "low", label: "Flexible", emoji: "🌱", color: "green" },
                        { value: "medium", label: "Normal", emoji: "⚡", color: "blue" },
                        { value: "high", label: "Urgent", emoji: "🔥", color: "red" }
                    ].map((p) => (
                        <button
                            key={p.value}
                            type="button"
                            onClick={() => setPriority(p.value as any)}
                            className={`p-3 rounded-md border text-center transition-all ${priority === p.value
                                ? `border-${p.color}-500 bg-${p.color}-50`
                                : 'border-gray-300 bg-white hover:border-gray-400'
                                }`}
                        >
                            <div className="text-xl mb-0.5">{p.emoji}</div>
                            <div className="text-sm font-semibold text-gray-900">{p.label}</div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
