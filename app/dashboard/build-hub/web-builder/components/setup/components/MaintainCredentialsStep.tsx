import React from "react";

interface MaintainCredentialsStepProps {
    websiteUrl: string;
    setWebsiteUrl: (val: string) => void;
    loginUrl: string;
    setLoginUrl: (val: string) => void;
    username: string;
    setUsername: (val: string) => void;
    password: string;
    setPassword: (val: string) => void;
    noCredentials: boolean;
    setNoCredentials: (val: boolean) => void;
    otherInfo: string;
    setOtherInfo: (val: string) => void;
    attachments: File[];
    handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    handleRemoveAttachment: (index: number) => void;
}

export function MaintainCredentialsStep({
    websiteUrl,
    setWebsiteUrl,
    loginUrl,
    setLoginUrl,
    username,
    setUsername,
    password,
    setPassword,
    noCredentials,
    setNoCredentials,
    otherInfo,
    setOtherInfo,
    attachments,
    handleFileChange,
    handleRemoveAttachment
}: MaintainCredentialsStepProps) {
    return (
        <div className="space-y-6 animate-in fade-in">
            <div>
                <h3 className="text-lg font-semibold text-gray-900">Access Credentials & Files</h3>
                <p className="text-sm text-gray-500 mt-1">Provide necessary credentials or upload configuration files (like .env) for us to access and maintain your site.</p>
            </div>

            <div className="space-y-4">
                <div className={`flex items-center justify-between ${!noCredentials ? 'border-b border-blue-200 pb-2' : ''}`}>
                    <h4 className="text-sm font-semibold text-blue-900">Login Details</h4>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="noCredentials"
                            checked={noCredentials}
                            onChange={(e) => setNoCredentials(e.target.checked)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                        <label htmlFor="noCredentials" className="text-sm text-blue-900 font-medium cursor-pointer select-none">
                            Not required / I don't have credentials
                        </label>
                    </div>
                </div>

                {!noCredentials && (
                    <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                        <div>
                            <label htmlFor="loginUrl" className="block text-sm font-medium text-gray-700 mb-1">Admin/Login URL</label>
                            <input
                                id="loginUrl"
                                type="text"
                                value={loginUrl}
                                onChange={(e) => setLoginUrl(e.target.value)}
                                placeholder="e.g., https://example.com/wp-admin"
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">Username or Email</label>
                                <input
                                    id="username"
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="admin"
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                <input
                                    id="password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="rounded-xl">
                <label htmlFor="websiteUrl" className="block text-sm font-medium text-gray-700 mb-2">Website URL</label>
                <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
                    <span className="px-3 py-2 bg-gray-100 text-sm text-gray-600 font-medium border-r border-gray-300">https://</span>
                    <input
                        id="websiteUrl"
                        type="text"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="example.com"
                        className="flex-1 px-3 py-2 text-sm border-0 focus:outline-none"
                    />
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-sm font-semibold text-gray-900 border-b pb-2">Other Information & Attachments</h4>
                <div>
                    <label htmlFor="otherInfo" className="block text-sm font-medium text-gray-700 mb-1">Specific Tasks & Instructions</label>
                    <textarea
                        id="otherInfo"
                        value={otherInfo}
                        onChange={(e) => setOtherInfo(e.target.value)}
                        rows={4}
                        placeholder="e.g., Hosting provider login, cPanel access, specific bugs to fix, features to update..."
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    ></textarea>
                </div>

                <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Share configuration files (.env) or documents</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors">
                        <input
                            type="file"
                            multiple
                            onChange={handleFileChange}
                            className="hidden"
                            id="maintain-file-upload"
                        />
                        <label htmlFor="maintain-file-upload" className="cursor-pointer flex flex-col items-center justify-center">
                            <span className="text-3xl mb-2">📁</span>
                            <span className="text-sm font-medium text-gray-900">Drop files here or click to browse</span>
                            <span className="text-xs text-gray-500 mt-1">Max 10MB each</span>
                        </label>
                    </div>

                    {attachments.length > 0 && (
                        <div className="mt-4 space-y-2">
                            {attachments.map((file, index) => (
                                <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded-md text-sm border border-gray-200">
                                    <div className="flex items-center gap-2 truncate">
                                        <span className="text-gray-400">📄</span>
                                        <span className="truncate font-medium text-gray-700">{file.name}</span>
                                    </div>
                                    <button
                                        onClick={() => handleRemoveAttachment(index)}
                                        className="ml-2 text-red-400 hover:text-red-600 transition-colors"
                                        title="Remove file"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
