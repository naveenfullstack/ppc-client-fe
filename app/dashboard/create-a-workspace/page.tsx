"use client"
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";

export default function CreateAWorkspacePage() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [formData, setFormData] = useState({
        companyName: "",
        businessType: "",
        industry: "",
        country: "",
        website: "",
        description: ""
    });

    useEffect(() => {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
        }
    }, [router]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Workspace data:", formData);
        // Add API call here
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    return (
        <div className="max-[769px]:hidden flex min-h-screen text-black bg-gray-50">
            <DefaultSideMenu />
            <div className="w-full">
                <DefaultHeader />
                <div className="p-8 space-y-8">
                    {/* Header Section */}
                    <div className="space-y-2">
                        <h1 className="font-bold text-3xl text-gray-900">Create A Workspace</h1>
                        <p className="text-gray-600">Set up your new workspace with company details and preferences</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-8">
                        {/* Company Details Card */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Company Details</h2>
                                <p className="text-sm text-gray-500 mt-1">Basic information about your company</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label htmlFor="companyName" className="block text-sm font-medium text-gray-700">
                                        Company Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="companyName"
                                        name="companyName"
                                        value={formData.companyName}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                        placeholder="Enter your company name"
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="businessType" className="block text-sm font-medium text-gray-700">
                                        Business Type <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="businessType"
                                        name="businessType"
                                        value={formData.businessType}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                        required
                                    >
                                        <option value="">Select business type</option>
                                        <option value="sole-proprietorship">Sole Proprietorship</option>
                                        <option value="partnership">Partnership</option>
                                        <option value="corporation">Corporation</option>
                                        <option value="llc">LLC</option>
                                        <option value="non-profit">Non-Profit</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="industry" className="block text-sm font-medium text-gray-700">
                                        Industry <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="industry"
                                        name="industry"
                                        value={formData.industry}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                        required
                                    >
                                        <option value="">Select industry</option>
                                        <option value="technology">Technology</option>
                                        <option value="finance">Finance</option>
                                        <option value="healthcare">Healthcare</option>
                                        <option value="retail">Retail</option>
                                        <option value="education">Education</option>
                                        <option value="manufacturing">Manufacturing</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="country" className="block text-sm font-medium text-gray-700">
                                        Country <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="country"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                        required
                                    >
                                        <option value="">Select country</option>
                                        <option value="us">United States</option>
                                        <option value="uk">United Kingdom</option>
                                        <option value="ca">Canada</option>
                                        <option value="au">Australia</option>
                                        <option value="in">India</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label htmlFor="website" className="block text-sm font-medium text-gray-700">
                                        Website URL
                                    </label>
                                    <input
                                        type="url"
                                        id="website"
                                        name="website"
                                        value={formData.website}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                        placeholder="https://example.com"
                                    />
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                                        Description
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        rows={4}
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white resize-none"
                                        placeholder="Brief description of your company..."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end pt-4 space-x-4">
                            <button
                                type="button"
                                onClick={() => router.back()}
                                className="hover:cursor-pointer px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="hover:cursor-pointer px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
                            >
                                Create Workspace
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
};