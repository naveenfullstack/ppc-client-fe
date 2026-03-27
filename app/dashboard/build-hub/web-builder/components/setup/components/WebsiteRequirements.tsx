interface WebsiteRequirementsProps {
    requirements: string;
    setRequirements: (value: string) => void;
    designURL: string;
    setDesignURL: (value: string) => void;
    functionalities: string[];
    functionalityInput: string;
    setFunctionalityInput: (value: string) => void;
    onAddFunctionality: () => void;
    onRemoveFunctionality: (index: number) => void;
    attachments: File[];
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onRemoveAttachment: (index: number) => void;
}

export default function WebsiteRequirements({
    requirements,
    setRequirements,
    designURL,
    setDesignURL,
    functionalities,
    functionalityInput,
    setFunctionalityInput,
    onAddFunctionality,
    onRemoveFunctionality,
    attachments,
    onFileChange,
    onRemoveAttachment,
}: WebsiteRequirementsProps) {
    return (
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
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), onAddFunctionality())}
                        placeholder="Type a feature and press Enter..."
                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                        type="button"
                        onClick={onAddFunctionality}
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
                                    onClick={() => onRemoveFunctionality(index)}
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
                        onChange={onFileChange}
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
                                    onClick={() => onRemoveAttachment(index)}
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
    );
}
