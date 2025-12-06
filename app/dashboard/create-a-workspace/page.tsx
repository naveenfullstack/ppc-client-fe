"use client"
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/shared/utils/auth";
import Loader from "@/shared/components/loaders/Loader";
import DefaultHeader from "@/shared/components/header/dashboardHeader";
import DefaultSideMenu from "@/shared/components/sideMenu/defaultSideMenu";
import CountrySelector from "@/shared/components/CountrySelector";
import industries from "@/shared/json/industries.json";

export default function CreateAWorkspacePage() {
    const router = useRouter();
    const [checking, setChecking] = useState(true);
    const [noDomain, setNoDomain] = useState(false);
    const [noPhysicalLocation, setNoPhysicalLocation] = useState(false);
    const [formData, setFormData] = useState({
        companyName: "",
        businessType: "",
        industry: "",
        country: "",
        website: "",
        address: "",
        contactNumber1: "",
        contactNumber2: "",
        googleMapsUrl: "",
        phoneCountryCode1: "",
        phoneCountryCode2: ""
    });

    const [branches, setBranches] = useState([
        { id: 1, branchName: "", location: "", country: "", googleMapsUrl: "", noPhysicalLocation: false }
    ]);

    useEffect(() => {
        // Check if user is authenticated
        if (!isAuthenticated()) {
            router.push("/auth");
        } else {
            setChecking(false);
        }
    }, [router]);

    useEffect(() => {
        // Fetch user's country based on IP address
        const fetchUserCountry = async () => {
            try {
                const response = await fetch('https://ipapi.co/json/');
                const data = await response.json();
                if (data.country_code) {
                    setFormData(prev => ({
                        ...prev,
                        country: data.country_code,
                        phoneCountryCode1: data.country_code,
                        phoneCountryCode2: data.country_code
                    }));
                    // Set default country for first branch
                    setBranches(prev => prev.map((branch, index) =>
                        index === 0 ? { ...branch, country: data.country_code } : branch
                    ));
                }
            } catch (error) {
                console.error('Failed to fetch user country:', error);
                // Default to US if fetch fails
                setFormData(prev => ({
                    ...prev,
                    country: 'US',
                    phoneCountryCode1: 'US',
                    phoneCountryCode2: 'US'
                }));
                setBranches(prev => prev.map((branch, index) =>
                    index === 0 ? { ...branch, country: 'US' } : branch
                ));
            }
        };

        if (!checking) {
            fetchUserCountry();
        }
    }, [checking]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleBranchChange = (id: number, field: string, value: string) => {
        setBranches(prev => prev.map(branch =>
            branch.id === id ? { ...branch, [field]: value } : branch
        ));
    };

    const addBranch = () => {
        const newId = branches.length > 0 ? Math.max(...branches.map(b => b.id)) + 1 : 1;
        // Set default country to user's country from formData
        setBranches(prev => [...prev, { id: newId, branchName: "", location: "", country: formData.country || "", googleMapsUrl: "", noPhysicalLocation: false }]);
    };

    const removeBranch = (id: number) => {
        if (branches.length > 1) {
            setBranches(prev => prev.filter(branch => branch.id !== id));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Workspace data:", formData);
        console.log("Branches:", branches);
        // Add API call here
    };

    if (checking) {
        return <Loader message="Verifying access..." />;
    }

    return (
        <div className="flex min-h-screen text-black">
            <div className="min-[769px]:block hidden"><DefaultSideMenu /></div>
            
            <div className="w-full">
                <DefaultHeader />
                <div className="max-[769px]:p-4 p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-64px)]">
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

                            <div className="flex items-center gap-8">
                                <img src="https://img.freepik.com/free-vector/colorful-company-logo-template-with-tagline_23-2148802643.jpg?semt=ais_incoming&w=740&q=80" alt="company-logo" className="w-40 rounded" />
                                <p className="font-bold text-blue-600">Upload</p>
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
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22%236b7280%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%2F%3E%3C%2Fsvg%3E')] bg-[length:16px_16px] bg-[right_1rem_center] bg-no-repeat pr-10"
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
                                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22%236b7280%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%2F%3E%3C%2Fsvg%3E')] bg-[length:16px_16px] bg-[right_1rem_center] bg-no-repeat pr-10"
                                        required
                                    >
                                        <option value="">Select industry</option>
                                        {industries.map((industry) => (
                                            <option key={industry.value} value={industry.value}>
                                                {industry.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label htmlFor="country" className="block text-sm font-medium text-gray-700">
                                        Country <span className="text-red-500">*</span>
                                    </label>
                                    <CountrySelector
                                        value={formData.country}
                                        onChange={(country) => setFormData(prev => ({ ...prev, country: country.code }))}
                                        placeholder="Select country"
                                        required={true}
                                    />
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
                                        disabled={noDomain}
                                        className={`w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm ${noDomain ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                                        placeholder="https://example.com"
                                    />
                                    <div className="flex items-center gap-2 mt-2">
                                        <input
                                            type="checkbox"
                                            id="noDomain"
                                            checked={noDomain}
                                            onChange={(e) => {
                                                setNoDomain(e.target.checked);
                                                if (e.target.checked) {
                                                    setFormData(prev => ({ ...prev, website: "" }));
                                                }
                                            }}
                                            className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                        />
                                        <label htmlFor="noDomain" className="text-sm text-gray-600 cursor-pointer">
                                            I don't have a domain
                                        </label>
                                    </div>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                                        Address <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        id="address"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        disabled={noPhysicalLocation}
                                        className={`w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm ${noPhysicalLocation ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                                        placeholder="Enter your business address"
                                        required={!noPhysicalLocation}
                                    />
                                    <div className="flex items-center gap-2 mt-2">
                                        <input
                                            type="checkbox"
                                            id="noPhysicalLocation"
                                            checked={noPhysicalLocation}
                                            onChange={(e) => {
                                                setNoPhysicalLocation(e.target.checked);
                                                if (e.target.checked) {
                                                    setFormData(prev => ({ ...prev, address: "", googleMapsUrl: "" }));
                                                }
                                            }}
                                            className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                        />
                                        <label htmlFor="noPhysicalLocation" className="text-sm text-gray-600 cursor-pointer">
                                            I don't have a physical location
                                        </label>
                                    </div>
                                </div>

                                <div className="max-[980px]:col-span-2 space-y-2">
                                    <label htmlFor="contactNumber1" className="block text-sm font-medium text-gray-700">
                                        Primary Contact Number <span className="text-red-500">*</span>
                                    </label>
                                    <div className="flex gap-0">
                                        <div className="w-32">
                                            <CountrySelector
                                                value={formData.phoneCountryCode1}
                                                onChange={(country) => setFormData(prev => ({ ...prev, phoneCountryCode1: country.code }))}
                                                placeholder="+0"
                                                showPhoneCode={true}
                                                required={true}
                                                compact={true}
                                            />
                                        </div>
                                        <input
                                            type="tel"
                                            id="contactNumber1"
                                            name="contactNumber1"
                                            value={formData.contactNumber1}
                                            onChange={handleInputChange}
                                            className="flex-1 px-4 py-2.5 border border-gray-300 border-l-0 rounded-r-lg outline-none transition-all text-sm bg-white"
                                            placeholder="Enter your contact number"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="max-[980px]:col-span-2 space-y-2">
                                    <label htmlFor="contactNumber2" className="block text-sm font-medium text-gray-700">
                                        Secondary Contact Number
                                    </label>
                                    <div className="flex gap-0">
                                        <div className="w-32">
                                            <CountrySelector
                                                value={formData.phoneCountryCode2}
                                                onChange={(country) => setFormData(prev => ({ ...prev, phoneCountryCode2: country.code }))}
                                                placeholder="+0"
                                                showPhoneCode={true}
                                                compact={true}
                                            />
                                        </div>
                                        <input
                                            type="tel"
                                            id="contactNumber2"
                                            name="contactNumber2"
                                            value={formData.contactNumber2}
                                            onChange={handleInputChange}
                                            className="flex-1 px-4 py-2.5 border border-gray-300 border-l-0 rounded-r-lg outline-none transition-all text-sm bg-white"
                                            placeholder="Enter your contact number"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <label htmlFor="googleMapsUrl" className="block text-sm font-medium text-gray-700">
                                        Google Maps URL
                                    </label>
                                    <input
                                        type="url"
                                        id="googleMapsUrl"
                                        name="googleMapsUrl"
                                        value={formData.googleMapsUrl}
                                        onChange={handleInputChange}
                                        disabled={noPhysicalLocation}
                                        className={`w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm ${noPhysicalLocation ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                                        placeholder="https://maps.google.com/..."
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Branch Details Card */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-gray-900">Branch Details</h2>
                                    <p className="text-sm text-gray-500 mt-1">Add your business branches and locations</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={addBranch}
                                    className="px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                                >
                                    + Add Branch
                                </button>
                            </div>

                            <div className="space-y-6">
                                {branches.map((branch, index) => (
                                    <div key={branch.id} className="border border-gray-200 rounded-lg p-4 space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-sm font-semibold text-gray-900">Branch {index + 1}</h3>
                                            {branches.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeBranch(branch.id)}
                                                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label htmlFor={`branchName-${branch.id}`} className="block text-sm font-medium text-gray-700">
                                                    Branch Name <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    id={`branchName-${branch.id}`}
                                                    value={branch.branchName}
                                                    onChange={(e) => handleBranchChange(branch.id, "branchName", e.target.value)}
                                                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm bg-white"
                                                    placeholder="Enter branch name"
                                                    required
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <label htmlFor={`country-${branch.id}`} className="block text-sm font-medium text-gray-700">
                                                    Country <span className="text-red-500">*</span>
                                                </label>
                                                <CountrySelector
                                                    value={branch.country}
                                                    onChange={(country) => handleBranchChange(branch.id, "country", country.code)}
                                                    placeholder="Select country"
                                                    required={true}
                                                />
                                            </div>

                                            <div className="space-y-2 max-[980px]:col-span-2">
                                                <label htmlFor={`location-${branch.id}`} className="block text-sm font-medium text-gray-700">
                                                    Location <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    id={`location-${branch.id}`}
                                                    value={branch.location}
                                                    onChange={(e) => handleBranchChange(branch.id, "location", e.target.value)}
                                                    disabled={branch.noPhysicalLocation}
                                                    className={`w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm ${branch.noPhysicalLocation ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                                                    placeholder="Enter branch location"
                                                    required={!branch.noPhysicalLocation}
                                                />
                                                <div className="flex items-center gap-2 mt-2">
                                                    <input
                                                        type="checkbox"
                                                        id={`noPhysicalLocation-${branch.id}`}
                                                        checked={branch.noPhysicalLocation || false}
                                                        onChange={(e) => {
                                                            const checked = e.target.checked;
                                                            setBranches(prev => prev.map(b =>
                                                                b.id === branch.id
                                                                    ? { ...b, noPhysicalLocation: checked, location: checked ? "" : b.location, googleMapsUrl: checked ? "" : b.googleMapsUrl }
                                                                    : b
                                                            ));
                                                        }}
                                                        className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
                                                    />
                                                    <label htmlFor={`noPhysicalLocation-${branch.id}`} className="text-sm text-gray-600 cursor-pointer">
                                                        I don't have a physical location
                                                    </label>
                                                </div>
                                            </div>

                                            <div className="space-y-2 max-[980px]:col-span-2">
                                                <label htmlFor={`branchGoogleMapsUrl-${branch.id}`} className="block text-sm font-medium text-gray-700">
                                                    Google Maps URL
                                                </label>
                                                <input
                                                    type="url"
                                                    id={`branchGoogleMapsUrl-${branch.id}`}
                                                    value={branch.googleMapsUrl}
                                                    onChange={(e) => handleBranchChange(branch.id, "googleMapsUrl", e.target.value)}
                                                    disabled={branch.noPhysicalLocation}
                                                    className={`w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none transition-all text-sm ${branch.noPhysicalLocation ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                                                    placeholder="https://maps.google.com/..."
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end pt-4 space-x-4 text-sm">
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