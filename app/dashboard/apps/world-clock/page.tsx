'use client'

import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useState, useEffect, useMemo } from "react";
import { DateTime } from 'luxon';
import { HiOutlinePlus as PlusIcon, HiOutlineXMark as XMarkIcon, HiOutlineMagnifyingGlass as SearchIcon, HiOutlineClock as ClockIcon } from 'react-icons/hi2';
import { useToast } from "@/shared/components/alerts";
import countriesData from "@/shared/json/countries.json";
import citiesData from "@/shared/json/cities.json";
import Cookies from "js-cookie";
import { useWorldClock } from "@/shared/hooks/apps/world-clock/useWorldClock";

interface TimeZone {
    id: string;
    name: string;
    timezone: string;
}

interface CountryData {
    label: string;
    timezone: string;
}

interface CityData {
    name: string;
    timezone: string;
    countryName: string;
    country: string;
    lat: string;
    lng: string;
}

const AVAILABLE_TIMEZONES = countriesData.map((country: CountryData) => ({
    name: country.label,
    timezone: country.timezone,
}));

export default function WorldClockPage() {
    const { showToast } = useToast();
    const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    const { timeZones, isLoading, addTimezone, removeTimezone } = useWorldClock(workspaceId);
    const [currentTime, setCurrentTime] = useState<{ [key: string]: DateTime }>({});
    const [estimatedTimes, setEstimatedTimes] = useState<{ [key: string]: DateTime }>({});
    const [showModal, setShowModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTimezones, setSelectedTimezones] = useState<(typeof AVAILABLE_TIMEZONES[0] | CityData)[]>([]);
    const [showTimeEstimate, setShowTimeEstimate] = useState(false);
    const [estimateTime, setEstimateTime] = useState<string>('');
    const [estimateZoneId, setEstimateZoneId] = useState<string | null>(null);
    const [showZoneDropdown, setShowZoneDropdown] = useState(false);
    const [zoneSearchQuery, setZoneSearchQuery] = useState('');
    const [appliedEstimateZoneId, setAppliedEstimateZoneId] = useState<string | null>(null);
    const [appliedEstimateTime, setAppliedEstimateTime] = useState<string>('');

    const formattedAppliedEstimateTime = useMemo(() => {
        if (!appliedEstimateTime) {
            return '';
        }
        try {
            const [hour, minute] = appliedEstimateTime.split(':');
            return DateTime.fromObject({
                hour: parseInt(hour, 10),
                minute: parseInt(minute, 10),
            }).toFormat('hh:mm a');
        } catch (error) {
            return appliedEstimateTime;
        }
    }, [appliedEstimateTime]);

    useEffect(() => {
        const savedWorkspace = Cookies.get('pepcut_selected_workspace');
        if (savedWorkspace) {
            try {
                const workspace = JSON.parse(savedWorkspace);
                setWorkspaceId(workspace.workspaceId);
            } catch (error) {
                showToast('Could not load workspace.', 'error');
            }
        }
    }, []);

    // Filter cities based on search query
    const filteredCities = useMemo(() => {
        if (!searchQuery.trim()) return [];

        const query = searchQuery.toLowerCase();

        // First, check if query matches any timezone exactly
        const matchingTimezone = (citiesData as CityData[]).find(
            city => city.timezone?.toLowerCase?.() === query
        );

        if (matchingTimezone) {
            // If timezone matches, show all cities with that timezone
            return (citiesData as CityData[])
                .filter(city => city.timezone?.toLowerCase?.() === query)
                .slice(0, 50);
        }

        const allCities = citiesData as CityData[];

        // Prioritize exact matches
        const exactMatches = allCities.filter(city => {
            try {
                return city.name?.toLowerCase?.() === query;
            } catch {
                return false;
            }
        });

        // Then, get prefix matches that are not exact
        const prefixMatches = allCities.filter(city => {
            try {
                return city.name?.toLowerCase?.().startsWith(query) && city.name?.toLowerCase?.() !== query;
            } catch {
                return false;
            }
        });

        return [...exactMatches, ...prefixMatches].slice(0, 50); // Limit to 50 results for performance
    }, [searchQuery]);

    // Update time every second - always show current time
    useEffect(() => {
        const updateTime = () => {
            try {
                const newTime: { [key: string]: DateTime } = {};
                timeZones.forEach((tz: TimeZone) => {
                    newTime[tz.id] = DateTime.now().setZone(tz.timezone);
                });
                setCurrentTime(newTime);
            } catch (error) {
                showToast('Error updating time', 'error');
            }
        };

        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, [timeZones.map((tz: { id: any; }) => tz.id).join(','), showToast]);

    // Calculate estimated times when estimate is applied
    useEffect(() => {
        if (!appliedEstimateZoneId || !appliedEstimateTime) {
            setEstimatedTimes({});
            return;
        }

        try {
            const selectedTz = timeZones.find((tz: TimeZone) => tz.id === appliedEstimateZoneId);
            if (selectedTz) {
                // Parse the time (HH:mm) and create a DateTime for today in the selected timezone
                const [hours, minutes] = appliedEstimateTime.split(':');
                const estimateDateTime = DateTime.now()
                    .setZone(selectedTz.timezone)
                    .set({ hour: parseInt(hours), minute: parseInt(minutes), second: 0, millisecond: 0 });

                if (estimateDateTime.isValid) {
                    // Convert to all timezones
                    const newEstimatedTimes: { [key: string]: DateTime } = {};
                    timeZones.forEach((tz: TimeZone) => {
                        newEstimatedTimes[tz.id] = estimateDateTime.setZone(tz.timezone);
                    });
                    setEstimatedTimes(newEstimatedTimes);
                }
            }
        } catch (error) {
            showToast('Error calculating estimate', 'error');
        }
    }, [timeZones.map((tz: { id: any; }) => tz.id).join(','), appliedEstimateZoneId, appliedEstimateTime, showToast]);

    // useToast hook is already set up, no need for local showToast function

    const handleToggleSelection = (tz: typeof AVAILABLE_TIMEZONES[0] | CityData) => {
        setSelectedTimezones(prev => {
            const isSelected = prev.some(selected => selected.timezone === tz.timezone);
            if (isSelected) {
                return prev.filter(selected => selected.timezone !== tz.timezone);
            } else {
                return [...prev, tz];
            }
        });
    };

    const handleConfirmAddition = async () => {
        if (!workspaceId) {
            showToast('No workspace selected.', 'error');
            return;
        }

        const timezonesToAdd = selectedTimezones.map(selectedTz => {
            const isCity = 'countryName' in selectedTz;
            const cityData = selectedTz as CityData;
            return {
                name: selectedTz.name,
                timezone: selectedTz.timezone,
                workspaceId: workspaceId,
                countryName: isCity ? cityData.countryName : selectedTz.name,
                country: isCity ? cityData.country : '',
            };
        });

        if (timezonesToAdd.length === 0) {
            return;
        }

        const payload = timezonesToAdd.length === 1 ? timezonesToAdd[0] : timezonesToAdd;
        addTimezone(payload, {
            onSuccess: () => {
                setShowModal(false);
                setSearchQuery('');
                setSelectedTimezones([]);
            }
        });
    };

    const handleRemoveTimeZone = (id: string) => {
        removeTimezone(id);
    };

    const drawClock = (time: DateTime) => {
        try {
            const hour = time.hour % 12;
            const minute = time.minute;
            const second = time.second;

            const hourDeg = (hour * 30) + (minute * 0.5);
            const minuteDeg = (minute * 6) + (second * 0.1);
            const secondDeg = second * 6;

            return { hourDeg, minuteDeg, secondDeg };
        } catch (error) {
            return { hourDeg: 0, minuteDeg: 0, secondDeg: 0 };
        }
    };

    return (
        <DashboardLayout>
            <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">World Clock</h1>
                        <p className="text-xs text-gray-500 mt-1">Manage timezones and track world time</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {appliedEstimateZoneId && (
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-50 border border-blue-200 rounded">
                                    <span className="font-medium text-blue-900">
                                        {timeZones.find((tz: TimeZone) => tz.id === appliedEstimateZoneId)?.name}
                                    </span>
                                    <span className="text-blue-700">
                                        {formattedAppliedEstimateTime}
                                    </span>
                                </div>
                                <button
                                    onClick={() => {
                                        setAppliedEstimateZoneId(null);
                                        setAppliedEstimateTime('');
                                        showToast('Estimate cleared', 'info');
                                    }}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-300 rounded hover:bg-blue-100 transition-colors"
                                >
                                    Clear Estimate
                                </button>
                            </div>
                        )}
                        {!appliedEstimateZoneId && (
                            <button
                                onClick={() => setShowTimeEstimate(true)}
                                className="inline-flex bg-white items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Time Estimate
                            </button>
                        )}
                        <button
                            onClick={() => {
                                setShowModal(true);
                                setSearchQuery('');
                                setSelectedTimezones([]);
                            }}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity"
                        >
                            <PlusIcon className="w-3 h-3 text-white" />
                            Add Timezone
                        </button>
                    </div>
                </div>

                {/* Clocks Grid */}
                {isLoading ? (
                    <div className="text-center py-14">
                        <p>Loading timezones...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 auto-rows-max">
                        {timeZones.map((tz: TimeZone) => {
                            const time = currentTime[tz.id];
                            const estimatedTime = estimatedTimes[tz.id];
                            const hands = time ? drawClock(time) : { hourDeg: 0, minuteDeg: 0, secondDeg: 0 };
                            const isEstimated = appliedEstimateZoneId !== null;

                            return (
                                <div key={tz.id} className={`bg-white border-2 border-gray-200 rounded-lg p-4 relative w-full transition-colors`}>
                                    <button
                                        onClick={() => handleRemoveTimeZone(tz.id)}
                                        className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-600 transition-colors"
                                        title="Remove timezone"
                                    >
                                        <XMarkIcon className="w-4 h-4" />
                                    </button>

                                    {/* Analog Clock */}
                                    <div className="flex justify-center mb-3">
                                        <div className="relative w-24 h-24">
                                            {/* Clock face */}
                                            <svg
                                                viewBox="0 0 100 100"
                                                className="w-full h-full"
                                                style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))' }}
                                            >
                                                {/* Circle */}
                                                <circle cx="50" cy="50" r="48" fill="white" stroke="#e5e7eb" strokeWidth="2" />

                                                {/* Hour markers */}
                                                {[...Array(12)].map((_, i) => {
                                                    const angle = (i * 30) * Math.PI / 180;
                                                    const x1 = 50 + 42 * Math.sin(angle);
                                                    const y1 = 50 - 42 * Math.cos(angle);
                                                    const x2 = 50 + 45 * Math.sin(angle);
                                                    const y2 = 50 - 45 * Math.cos(angle);
                                                    return (
                                                        <line
                                                            key={i}
                                                            x1={x1}
                                                            y1={y1}
                                                            x2={x2}
                                                            y2={y2}
                                                            stroke="#9ca3af"
                                                            strokeWidth="1.5"
                                                        />
                                                    );
                                                })}

                                                {/* Hour hand */}
                                                <line
                                                    x1="50"
                                                    y1="50"
                                                    x2={50 + 20 * Math.sin((hands.hourDeg * Math.PI) / 180)}
                                                    y2={50 - 20 * Math.cos((hands.hourDeg * Math.PI) / 180)}
                                                    stroke="#1f2937"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                />

                                                {/* Minute hand */}
                                                <line
                                                    x1="50"
                                                    y1="50"
                                                    x2={50 + 28 * Math.sin((hands.minuteDeg * Math.PI) / 180)}
                                                    y2={50 - 28 * Math.cos((hands.minuteDeg * Math.PI) / 180)}
                                                    stroke="#374151"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                />

                                                {/* Second hand */}
                                                <line
                                                    x1="50"
                                                    y1="50"
                                                    x2={50 + 30 * Math.sin((hands.secondDeg * Math.PI) / 180)}
                                                    y2={50 - 30 * Math.cos((hands.secondDeg * Math.PI) / 180)}
                                                    stroke="#ef4444"
                                                    strokeWidth="1"
                                                    strokeLinecap="round"
                                                />

                                                {/* Center dot */}
                                                <circle cx="50" cy="50" r="2.5" fill="#1f2937" />
                                            </svg>
                                        </div>
                                    </div>

                                    {/* Current Timezone info */}
                                    <div className="text-center">
                                        <h3 className="text-sm font-semibold text-gray-900">{tz.name}</h3>
                                        {time && (
                                            <>
                                                <p className="text-xl font-bold text-gray-900 mt-2">
                                                    {time.toFormat('hh:mm a')}
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    {time.toFormat('LLL d, yyyy')}
                                                </p>
                                            </>
                                        )}
                                    </div>

                                    {/* Estimated time display */}
                                    {isEstimated && estimatedTime && (
                                        <div className="mt-3 pt-3 border-t border-gray-200">
                                            <p className="text-xs text-center text-gray-500 mb-1">Estimated:</p>
                                            <p className="text-lg font-bold text-blue-600 text-center">
                                                {estimatedTime.toFormat('hh:mm a')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Empty state */}
                {!isLoading && timeZones.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-lg">
                        <div className="text-center py-14">
                            <ClockIcon className="mx-auto h-12 w-12 text-gray-400" />
                            <h3 className="mt-2 text-md font-medium text-gray-900">No Timezones Added</h3>
                            <p className="mt-1 text-xs text-gray-500">Get started by adding your first timezone.</p>
                            <div className="mt-6">
                                <button
                                    onClick={() => setShowModal(true)}
                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded hover:opacity-90 transition-opacity"
                                >
                                    <PlusIcon className="w-3 h-3" />
                                    Add Your First Timezone
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Time Estimate Modal */}
            {showTimeEstimate && (
                <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg w-96 flex flex-col max-h-[32rem]">
                        <div className="flex-shrink-0 px-6 py-4 flex items-center justify-between border-b border-gray-200">
                            <h2 className="text-base font-semibold text-gray-900">Time Estimate</h2>
                            <button
                                onClick={() => {
                                    setShowTimeEstimate(false);
                                    setEstimateTime('');
                                    setEstimateZoneId(null);
                                    setShowZoneDropdown(false);
                                    setZoneSearchQuery('');
                                }}
                                className="p-1 text-gray-400 hover:text-gray-600"
                            >
                                <XMarkIcon className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto">
                            <div className="space-y-4">
                                {/* Reference Timezone Selector */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Select Timezone</label>
                                    <div className="relative">
                                        <button
                                            onClick={() => setShowZoneDropdown(!showZoneDropdown)}
                                            className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-left bg-white"
                                        >
                                            {estimateZoneId ? timeZones.find((tz: TimeZone) => tz.id === estimateZoneId)?.name : 'Choose a timezone...'}
                                        </button>
                                        {showZoneDropdown && (
                                            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg z-10">
                                                <div className="p-2 border-b border-gray-200">
                                                    <input
                                                        type="text"
                                                        placeholder="Search timezone..."
                                                        value={zoneSearchQuery}
                                                        onChange={(e) => setZoneSearchQuery(e.target.value)}
                                                        className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:border-primary"
                                                        autoFocus
                                                    />
                                                </div>
                                                <div className="max-h-48 overflow-y-auto">
                                                    {timeZones
                                                        .filter((tz: TimeZone) => tz.name.toLowerCase().includes(zoneSearchQuery.toLowerCase()))
                                                        .map((tz: TimeZone) => (
                                                            <button
                                                                key={tz.id}
                                                                onClick={() => {
                                                                    setEstimateZoneId(tz.id);
                                                                    setShowZoneDropdown(false);
                                                                    setZoneSearchQuery('');
                                                                }}
                                                                className={`w-full px-3 py-2 text-xs text-left hover:bg-gray-100 ${estimateZoneId === tz.id ? 'bg-primary text-white' : ''}`}
                                                            >
                                                                {tz.name}
                                                            </button>
                                                        ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Time Input (only time, no date) */}
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Select Time</label>
                                    <input
                                        type="time"
                                        value={estimateTime}
                                        onChange={(e) => setEstimateTime(e.target.value)}
                                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                    />
                                </div>

                                {/* Info */}
                                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                                    <p className="text-xs text-blue-800">
                                        <strong>Select a timezone and time.</strong> All zones will show the corresponding time in yellow.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-shrink-0 px-6 py-3 border-t border-gray-200 flex justify-end gap-2">
                            <button
                                type="button"
                                className="inline-flex justify-center items-center rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
                                onClick={() => {
                                    setShowTimeEstimate(false);
                                    setEstimateTime('');
                                    setEstimateZoneId(null);
                                    setShowZoneDropdown(false);
                                    setZoneSearchQuery('');
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="inline-flex justify-center items-center rounded border border-transparent bg-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 focus:outline-none disabled:opacity-50"
                                onClick={() => {
                                    setAppliedEstimateZoneId(estimateZoneId);
                                    setAppliedEstimateTime(estimateTime);
                                    setShowTimeEstimate(false);
                                    setEstimateTime('');
                                    setEstimateZoneId(null);
                                    setShowZoneDropdown(false);
                                    setZoneSearchQuery('');
                                    showToast('Time estimate applied', 'success');
                                }}
                                disabled={!estimateZoneId || !estimateTime}
                            >
                                Apply
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg w-96 flex flex-col max-h-[32rem]">
                        <div className="flex-shrink-0 px-6 py-4 flex items-center justify-between border-b border-gray-200">
                            <h2 className="text-base font-semibold text-gray-900">Add Timezone</h2>
                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    setSearchQuery('');
                                    setSelectedTimezones([]);
                                }}
                                className="p-1 text-gray-400 hover:text-gray-600"
                            >
                                <XMarkIcon className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 p-3 overflow-y-auto">
                            {/* Search Input */}
                            <div className="mb-1 relative">
                                <SearchIcon className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by city, country, or timezone..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    autoComplete="off"
                                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                />
                            </div>

                            {/* Results */}
                            <div className="space-y-2">
                                {searchQuery.trim() ? (
                                    <>
                                        {filteredCities.length > 0 ? (
                                            filteredCities.map((city, index) => {
                                                const isSelected = selectedTimezones.some(s => s.timezone === city.timezone && s.name === city.name);
                                                return (
                                                    <label key={`${city.timezone}-${city.country}-${city.name}-${index}`} className={`w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer ${isSelected ? 'border-primary' : 'border-gray-200'}`}>
                                                        <input type="checkbox" checked={isSelected} onChange={() => handleToggleSelection(city)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                                                        <div>
                                                            <span className="font-medium text-gray-900">{city.name}</span>
                                                            <span className="text-xs text-gray-500 block">{city.countryName}</span>
                                                            <span className="text-xs text-primary">{city.timezone}</span>
                                                        </div>
                                                    </label>
                                                )
                                            })
                                        ) : (
                                            <div className="text-center py-6">
                                                <p className="text-sm text-gray-500">No cities found</p>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <p className="text-xs text-gray-500 py-2">Popular Countries</p>
                                        {AVAILABLE_TIMEZONES.slice(0, 20).map(tz => {
                                            const isSelected = selectedTimezones.some(s => s.timezone === tz.timezone);
                                            return (
                                                <label key={tz.timezone} className={`w-full flex items-center gap-3 text-left px-3 py-2 text-sm rounded border hover:bg-gray-50 transition-colors cursor-pointer ${isSelected ? 'border-primary' : 'border-gray-200'}`}>
                                                    <input type="checkbox" checked={isSelected} onChange={() => handleToggleSelection(tz)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                                                    <div>
                                                        <span className="font-medium text-gray-900">{tz.name}</span>
                                                        <span className="text-xs text-gray-500 block">{tz.timezone}</span>
                                                    </div>
                                                </label>
                                            )
                                        })}
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="flex-shrink-0 px-6 py-3 border-t border-gray-200 flex justify-end gap-2">
                            <button type="button" className="inline-flex justify-center items-center rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
                                onClick={() => {
                                    setShowModal(false);
                                    setSearchQuery('');
                                    setSelectedTimezones([]);
                                }}
                            >
                                Cancel
                            </button>
                            <button type="button" className="inline-flex justify-center items-center rounded border border-transparent bg-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 focus:outline-none disabled:opacity-50"
                                onClick={handleConfirmAddition}
                                disabled={selectedTimezones.length === 0}
                            >
                                {`Add Timezone (${selectedTimezones.length})`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toasts */}
            {/* Global toasts are now handled by ToastContainer */}
        </DashboardLayout>
    );
}