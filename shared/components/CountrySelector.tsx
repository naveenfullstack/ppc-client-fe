"use client"
import { useState, useRef, useEffect } from "react";
import countries from "@/shared/json/countries.json";

interface Country {
    code: string;
    label: string;
    phone: string;
    phoneLength?: number[];
    suggested?: boolean;
}

interface CountrySelectorProps {
    value: string;
    onChange: (country: Country) => void;
    placeholder?: string;
    showPhoneCode?: boolean;
    required?: boolean;
    compact?: boolean;
    disabled?: boolean;
}

export default function CountrySelector({ 
    value, 
    onChange, 
    placeholder = "Select country",
    showPhoneCode = false,
    required = false,
    compact = false,
    disabled = false
}: CountrySelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const selectedCountry = countries.find((c: Country) => c.code === value);

    // Filter countries based on search query
    const filteredCountries = countries.filter((country: Country) =>
        country.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        country.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (showPhoneCode && country.phone.includes(searchQuery))
    );

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            // Focus search input when dropdown opens
            setTimeout(() => searchInputRef.current?.focus(), 50);
        }

        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    const handleSelect = (country: Country) => {
        onChange(country);
        setIsOpen(false);
        setSearchQuery("");
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={`w-full ${compact ? 'px-3 py-2' : 'px-4 py-2'} ${compact ? 'border-0 rounded-l' : 'border border-gray-300 rounded'} outline-none transition-all text-sm text-left flex items-center justify-between ${disabled ? 'bg-gray-50 cursor-not-allowed text-gray-500' : 'bg-white hover:border-gray-400'}`}
            >
                <div className="flex items-center gap-2">
                    {selectedCountry ? (
                        <>
                            <img
                                src={`https://flagcdn.com/w20/${selectedCountry.code.toLowerCase()}.png`}
                                alt={selectedCountry.label}
                                className="w-5 h-auto"
                            />
                            {compact && showPhoneCode ? (
                                <span className="text-gray-900 font-medium">
                                    +{selectedCountry.phone}
                                </span>
                            ) : (
                                <span className="text-gray-900">
                                    {selectedCountry.label}
                                    {showPhoneCode && ` (+${selectedCountry.phone})`}
                                </span>
                            )}
                        </>
                    ) : (
                        <span className="text-gray-500">{placeholder}</span>
                    )}
                </div>
                <svg
                    className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isOpen && (
                <div className={`absolute z-50 ${compact ? 'min-w-[380px]' : 'w-full'} mt-2 bg-white border border-gray-300 rounded-lg shadow-lg max-h-80 overflow-hidden`}>
                    {/* Search Input */}
                    <div className="p-3 border-b border-gray-200 sticky top-0 bg-white">
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={showPhoneCode ? "Search by country or code..." : "Search country..."}
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md outline-none focus:border-primary"
                        />
                    </div>

                    {/* Country List */}
                    <div className="overflow-y-auto max-h-64">
                        {filteredCountries.length > 0 ? (
                            filteredCountries.map((country: Country) => (
                                <button
                                    key={country.code}
                                    type="button"
                                    onClick={() => handleSelect(country)}
                                    className={`w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-gray-50 transition-colors ${
                                        selectedCountry?.code === country.code ? "bg-blue-50" : ""
                                    }`}
                                >
                                    <img
                                        src={`https://flagcdn.com/w20/${country.code.toLowerCase()}.png`}
                                        alt={country.label}
                                        className="w-5 h-auto"
                                    />
                                    <span className="text-sm text-gray-900 flex-1">{country.label}</span>
                                    {showPhoneCode && (
                                        <span className="text-sm text-gray-500">+{country.phone}</span>
                                    )}
                                </button>
                            ))
                        ) : (
                            <div className="px-4 py-8 text-center text-sm text-gray-500">
                                No countries found
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
