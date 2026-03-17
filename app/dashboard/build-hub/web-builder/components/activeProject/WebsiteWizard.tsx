"use client";

import { useState } from "react";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { uploadToS3 } from "@/shared/utils/s3Upload";
import { getAuthToken } from "@/shared/utils/auth";

interface WizardProps {
    currentWorkspaceId: string;
    projectId?: string;
    onComplete: () => void;
}

export default function WebsiteWizard({ currentWorkspaceId, projectId, onComplete }: WizardProps) {
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [showConfetti, setShowConfetti] = useState(false);

    // Form data
    const [websiteName, setWebsiteName] = useState("");
    const [websiteType, setWebsiteType] = useState("");
    const [description, setDescription] = useState("");
    const [expectedDate, setExpectedDate] = useState("");
    const [budget, setBudget] = useState("");
    const [noBudget, setNoBudget] = useState(false);
    const [requirements, setRequirements] = useState("");
    const [designURL, setDesignURL] = useState("");
    const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
    const [functionalities, setFunctionalities] = useState<string[]>([]);
    const [functionalityInput, setFunctionalityInput] = useState("");
    const [attachments, setAttachments] = useState<File[]>([]);

    const websiteTypes = [
        {
            value: "business-website",
            label: "Business Website",
            icon: "💼",
            description: "Showcase your company professionally"
        },
        {
            value: "e-commerce",
            label: "Online Store",
            icon: "🛍️",
            description: "Start selling products online"
        },
        {
            value: "custom",
            label: "Custom Project",
            icon: "⚡",
            description: "Something unique in mind"
        },
        {
            value: "saas",
            label: "SaaS",
            icon: "☁️",
            description: "Software as a Service platform"
        }
    ];

    const handleNext = () => {
        if (step === 1 && (!websiteName || !websiteType)) {
            setError("Just a couple more details needed! 🎯");
            return;
        }
        setError("");
        setStep(step + 1);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 1000);
    };

    const handleBack = () => {
        setError("");
        setStep(step - 1);
    };

    const handleAddFunctionality = () => {
        if (functionalityInput.trim()) {
            setFunctionalities([...functionalities, functionalityInput.trim()]);
            setFunctionalityInput("");
        }
    };

    const handleRemoveFunctionality = (index: number) => {
        setFunctionalities(functionalities.filter((_, i) => i !== index));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const validFiles = files.filter(file => file.size <= 10 * 1024 * 1024);
            if (validFiles.length !== files.length) {
                setError("Some files were too large. We kept the ones under 10MB! 📦");
            }
            setAttachments([...attachments, ...validFiles]);
        }
    };

    const handleRemoveAttachment = (index: number) => {
        setAttachments(attachments.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        setError("");

        try {
            const formattedAttachments = [];
            for (const file of attachments) {
                const uploadResult = await uploadToS3(file);
                if (uploadResult.success && uploadResult.assetId && uploadResult.s3Url) {
                    formattedAttachments.push({
                        assetId: uploadResult.assetId,
                        s3Url: uploadResult.s3Url,
                        FileName: file.name,
                        fileType: file.type || "document"
                    });
                }
            }

            const requestData = {
                projectName: websiteName,
                type: websiteType,
                description: description || "An amazing website project",
                workspaceId: currentWorkspaceId,
                projectId: projectId || undefined,
                expectedDeliveryDate: expectedDate,
                budget: noBudget ? 0 : (parseFloat(budget) || 0),
                noBudget,
                requirement: {
                    notes: requirements || "Let's build something great!",
                    designURL,
                    priority,
                    attachments: formattedAttachments,
                    expectedFunctionalities: functionalities
                },
                process: [
                    {
                        name: "Development Reqested",
                        domain: ""
                    }
                ]
            };

            const token = getAuthToken();
            await apiClient.post(API_ENDPOINTS.WORK_REQ, requestData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            onComplete();
        } catch (error: any) {
            setError(error.response?.data?.message || error.message || 'Oops! Something went wrong. Let\'s try again! 🔄');
        } finally {
            setIsSubmitting(false);
        }
    };

    const stepTitles = [
        { title: "What are we building?", subtitle: "Tell us your vision ✨", emoji: "🚀" },
        { title: "When do you need it?", subtitle: "Let's set your timeline 📅", emoji: "⏰" },
        { title: "Any special requests?", subtitle: "Make it uniquely yours 🎨", emoji: "✨" }
    ];

    return (
        <div className="max-w-4xl">
            {/* Confetti Effect */}
            {showConfetti && (
                <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
                    <div className="text-6xl animate-bounce">🎉</div>
                </div>
            )}

            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {/* Header with Dynamic Content */}
                <div className="bg-white px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl">{stepTitles[step - 1].emoji}</span>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">
                                    {stepTitles[step - 1].title}
                                </h2>
                                <p className="text-xs text-gray-500">
                                    {stepTitles[step - 1].subtitle}
                                </p>
                            </div>
                        </div>
                        {/* Budget Display */}
                        {budget && !noBudget && (
                            <div className="bg-blue-50 px-4 py-2 rounded-md border border-blue-200">
                                <div className="text-xs text-gray-600 font-medium">Budget</div>
                                <div className="text-lg font-semibold text-gray-900">${parseInt(budget).toLocaleString()}</div>
                            </div>
                        )}
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-4 space-y-1">
                        <div className="flex justify-between text-xs text-gray-600">
                            <span>Your Progress</span>
                            <span>{Math.round((step / 3) * 100)}% Complete</span>
                        </div>
                        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-blue-600 rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${(step / 3) * 100}%` }}
                            />
                        </div>
                        <div className="flex justify-between text-xs text-gray-500">
                            <span>✓ Started</span>
                            <span className={step >= 2 ? "text-gray-900 font-medium" : ""}>
                                {step >= 2 ? "✓" : "○"} Almost there
                            </span>
                            <span className={step === 3 ? "text-gray-900 font-medium" : ""}>
                                {step === 3 ? "✓" : "○"} Final step
                            </span>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {error && (
                        <div className="mb-4 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800 flex items-center gap-2">
                            <span>💡</span>
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Step 1: Basic Information */}
                    {step === 1 && (
                        <div className="space-y-5 animate-fadeIn">
                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    What should we call your project? ✏️
                                </label>
                                <input
                                    type="text"
                                    value={websiteName}
                                    onChange={(e) => setWebsiteName(e.target.value)}
                                    placeholder="e.g., My Awesome Startup, John's Portfolio..."
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    autoFocus
                                />
                                <p className="mt-1 text-xs text-gray-500">Don't worry, you can always change this later</p>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    What type of website do you need? 🎯
                                </label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {websiteTypes.map((type) => (
                                        <button
                                            key={type.value}
                                            type="button"
                                            onClick={() => setWebsiteType(type.value)}
                                            className={`p-3 rounded-md border text-left transition-all ${websiteType === type.value
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-gray-300 bg-white hover:border-gray-400'
                                                }`}
                                        >
                                            <div className="flex items-start gap-2">
                                                <span className="text-xl">{type.icon}</span>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-semibold text-sm text-gray-900">
                                                        {type.label}
                                                    </div>
                                                    <div className="text-xs text-gray-500 mt-0.5">
                                                        {type.description}
                                                    </div>
                                                </div>
                                                {websiteType === type.value && (
                                                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                    </svg>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Tell us a bit more (optional) 💬
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="What's your vision? What makes your project special? (You can skip this for now)"
                                    rows={3}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
                                />
                            </div>
                        </div>
                    )}

                    {/* Step 2: Timeline & Budget */}
                    {step === 2 && (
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
                    )}

                    {/* Step 3: Requirements */}
                    {step === 3 && (
                        <div className="space-y-5 animate-fadeIn">
                            <div className="bg-purple-50 rounded-md p-3 border border-purple-100">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-lg">✨</span>
                                    <h3 className="text-sm font-medium text-gray-900">Almost there! Add your special touch</h3>
                                </div>
                                <p className="text-xs text-gray-600">These details are optional but help us nail your vision</p>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Any specific requirements? 📝
                                </label>
                                <textarea
                                    value={requirements}
                                    onChange={(e) => setRequirements(e.target.value)}
                                    placeholder="e.g., Mobile-first design, dark mode, specific colors... (Skip if you're not sure)"
                                    rows={4}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 resize-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Got design inspiration? 🎨
                                </label>
                                <input
                                    type="url"
                                    value={designURL}
                                    onChange={(e) => setDesignURL(e.target.value)}
                                    placeholder="Paste a link to designs you love (Figma, Pinterest, etc.)"
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Key features you need 🔑
                                </label>
                                <div className="flex gap-2 mb-2.5">
                                    <input
                                        type="text"
                                        value={functionalityInput}
                                        onChange={(e) => setFunctionalityInput(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFunctionality())}
                                        placeholder="Type a feature and press Enter..."
                                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddFunctionality}
                                        className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors border border-blue-700"
                                    >
                                        Add
                                    </button>
                                </div>
                                {functionalities.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {functionalities.map((func, index) => (
                                            <div
                                                key={index}
                                                className="group flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-xs text-gray-800 hover:border-blue-300 transition-all"
                                            >
                                                <span>✓ {func}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveFunctionality(index)}
                                                    className="text-gray-400 hover:text-red-500 transition-colors"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {functionalities.length === 0 && (
                                    <p className="text-xs text-gray-500 mt-2">💡 Examples: Contact form, User login, Payment integration, Blog...</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                                    Share any files 📎
                                </label>
                                <div className="border border-dashed border-gray-300 rounded-md p-4 text-center bg-gray-50 hover:bg-gray-100 transition-all cursor-pointer">
                                    <input
                                        type="file"
                                        multiple
                                        onChange={handleFileChange}
                                        className="hidden"
                                        id="file-upload"
                                        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip"
                                    />
                                    <label htmlFor="file-upload" className="cursor-pointer">
                                        <div className="text-2xl mb-1.5">📁</div>
                                        <p className="text-xs font-medium text-gray-700 mb-0.5">
                                            Drop files here or click to browse
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Logos, mockups, docs - anything that helps! (Max 10MB each)
                                        </p>
                                    </label>
                                </div>
                                {attachments.length > 0 && (
                                    <div className="mt-2.5 space-y-1.5">
                                        {attachments.map((file, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-md hover:border-gray-300 transition-all"
                                            >
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <span className="text-xl">📄</span>
                                                    <span className="text-sm text-gray-700 truncate">{file.name}</span>
                                                    <span className="text-xs text-gray-500">
                                                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveAttachment(index)}
                                                    className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                    {step > 1 ? (
                        <button
                            onClick={handleBack}
                            className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 hover:border-gray-400 transition-all"
                        >
                            ← Back
                        </button>
                    ) : (
                        <div></div>
                    )}

                    {step < 3 ? (
                        <button
                            onClick={handleNext}
                            className="px-6 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors border border-blue-700"
                        >
                            Continue →
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="px-6 py-2 text-xs font-semibold text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border border-green-700 flex items-center gap-2"
                        >
                            {isSubmitting ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <span>Submitting...</span>
                                </>
                            ) : (
                                <>
                                    <span>Request Development</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
