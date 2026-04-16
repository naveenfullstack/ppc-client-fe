import { useState, useRef, useEffect } from "react";
import { IoChevronDownSharp } from "react-icons/io5";
import { MdAdd, MdClose } from "react-icons/md";

interface Breakpoint {
    id: string;
    name: string;
    minWidth?: number;
    maxWidth?: number;
}

interface BreakpointManagerProps {
    onAddBreakpoint?: (css: string) => void;
}

export default function BreakpointManager({ onAddBreakpoint }: BreakpointManagerProps) {
    const [breakpoints, setBreakpoints] = useState<Breakpoint[]>([
        { id: "desktop", name: "Desktop" },
    ]);

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [activeBreakpoint, setActiveBreakpoint] = useState("desktop");
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Form state for adding new breakpoint
    const [newBreakpointForm, setNewBreakpointForm] = useState({
        name: "",
        minWidth: "",
        maxWidth: "",
    });

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            return () => document.removeEventListener("mousedown", handleClickOutside);
        }
    }, [isDropdownOpen]);

    const handleAddBreakpoint = () => {
        if (!newBreakpointForm.name.trim()) {
            alert("Please enter a breakpoint name");
            return;
        }

        const newBreakpoint: Breakpoint = {
            id: newBreakpointForm.name.toLowerCase().replace(/\s+/g, "-"),
            name: newBreakpointForm.name,
            minWidth: newBreakpointForm.minWidth ? parseInt(newBreakpointForm.minWidth) : undefined,
            maxWidth: newBreakpointForm.maxWidth ? parseInt(newBreakpointForm.maxWidth) : undefined,
        };

        // Generate CSS media query
        let conditions = [];
        if (newBreakpoint.minWidth) conditions.push(`(min-width: ${newBreakpoint.minWidth}px)`);
        if (newBreakpoint.maxWidth) conditions.push(`(max-width: ${newBreakpoint.maxWidth}px)`);

        let cssCode = "";
        if (conditions.length > 0) {
            cssCode = `@media screen and ${conditions.join(" and ")} {\n\n}`;
        }

        // Call callback to add CSS to code editor
        if (onAddBreakpoint && cssCode) {
            onAddBreakpoint(cssCode);
        }

        setBreakpoints([...breakpoints, newBreakpoint]);
        setNewBreakpointForm({ name: "", minWidth: "", maxWidth: "" });
        setIsAddModalOpen(false);
    };

    const handleDeleteBreakpoint = (id: string) => {
        if (breakpoints.length === 1) {
            alert("You must have at least one breakpoint");
            return;
        }
        setBreakpoints(breakpoints.filter((bp) => bp.id !== id));
        if (activeBreakpoint === id) {
            setActiveBreakpoint(breakpoints[0].id);
        }
    };

    return (
        <>
            {/* Breakpoint Dropdown Trigger */}
            <div
                ref={dropdownRef}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="text-xs relative border border-white/15 p-0.5 rounded px-2 flex items-center gap-2 cursor-pointer hover:bg-white/10"
            >
                <p>{breakpoints.find((b) => b.id === activeBreakpoint)?.name || "Desktop"}</p>
                <IoChevronDownSharp
                    className={`${isDropdownOpen ? "rotate-180" : ""} duration-200 transition-transform`}
                />

                {/* Dropdown Menu */}
                {isDropdownOpen && (
                    <div
                        className="absolute top-7 p-2 w-[150px] rounded border border-white/15 z-50 right-0 bg-black/80 space-y-1 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {breakpoints.map((breakpoint) => (
                            <div
                                key={breakpoint.id}
                                onClick={() => {
                                    setActiveBreakpoint(breakpoint.id);
                                    setIsDropdownOpen(false);
                                }}
                                className="flex items-center justify-between p-1.5 hover:bg-white/10 rounded cursor-pointer text-white/60 hover:text-white"
                            >
                                <div className="flex-1">
                                    <p className="text-xs">{breakpoint.name}</p>
                                    <p className="text-[10px] text-white/40">
                                        {breakpoint.minWidth && breakpoint.maxWidth
                                            ? `${breakpoint.minWidth}px - ${breakpoint.maxWidth}px`
                                            : breakpoint.minWidth
                                                ? `${breakpoint.minWidth}px+`
                                                : breakpoint.maxWidth
                                                    ? `<${breakpoint.maxWidth}px`
                                                    : "Default (no @media)"}
                                    </p>
                                </div>
                                {breakpoints.length > 1 && (
                                    <MdClose
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteBreakpoint(breakpoint.id);
                                        }}
                                        className="text-sm hover:text-red-400"
                                    />
                                )}
                            </div>
                        ))}

                        {/* Add New Breakpoint Button */}
                        <hr className="text-white/10" />
                        <div
                            onClick={() => {
                                setIsAddModalOpen(true);
                                setIsDropdownOpen(false);
                            }}
                            className="flex items-center gap-2 p-1.5 hover:bg-purple-400/20 rounded cursor-pointer text-purple-400 mt-2 pt-2"
                        >
                            <MdAdd className="text-sm" />
                            <p className="text-xs font-semibold">Add Breakpoint</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Add Breakpoint Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[1000]">
                    <div className="bg-black/90 border border-white/15 rounded-lg p-4 w-[400px] space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-white">Add New Breakpoint</h3>
                            <MdClose
                                onClick={() => {
                                    setIsAddModalOpen(false);
                                    setNewBreakpointForm({ name: "", minWidth: "", maxWidth: "" });
                                }}
                                className="cursor-pointer hover:text-red-400 text-lg"
                            />
                        </div>

                        {/* Breakpoint Name */}
                        <div className="space-y-1">
                            <label className="text-xs text-gray-400">Breakpoint Name</label>
                            <input
                                type="text"
                                placeholder="e.g., Tablet, Large Desktop"
                                value={newBreakpointForm.name}
                                onChange={(e) =>
                                    setNewBreakpointForm({ ...newBreakpointForm, name: e.target.value })
                                }
                                className="w-full bg-black/60 border border-white/15 rounded px-2 py-1.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-purple-400"
                            />
                        </div>

                        {/* Min Width */}
                        <div className="space-y-1">
                            <label className="text-xs text-gray-400">Min Width (px) - Optional</label>
                            <input
                                type="number"
                                placeholder="e.g., 768"
                                value={newBreakpointForm.minWidth}
                                onChange={(e) =>
                                    setNewBreakpointForm({ ...newBreakpointForm, minWidth: e.target.value })
                                }
                                className="w-full bg-black/60 border border-white/15 rounded px-2 py-1.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-purple-400"
                            />
                        </div>

                        {/* Max Width */}
                        <div className="space-y-1">
                            <label className="text-xs text-gray-400">Max Width (px) - Optional</label>
                            <input
                                type="number"
                                placeholder="e.g., 1023"
                                value={newBreakpointForm.maxWidth}
                                onChange={(e) =>
                                    setNewBreakpointForm({ ...newBreakpointForm, maxWidth: e.target.value })
                                }
                                className="w-full bg-black/60 border border-white/15 rounded px-2 py-1.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-purple-400"
                            />
                        </div>

                        {/* Info Text */}
                        <p className="text-[11px] text-white/40">
                            • Set only <span className="text-white/60">Min Width</span> for "1024px and up"
                            <br />• Set only <span className="text-white/60">Max Width</span> for "767px and below"
                            <br />• Set both for a range like "768px to 1023px"
                        </p>

                        {/* Action Buttons */}
                        <div className="flex items-center gap-2 pt-2">
                            <button
                                onClick={() => {
                                    setIsAddModalOpen(false);
                                    setNewBreakpointForm({ name: "", minWidth: "", maxWidth: "" });
                                }}
                                className="flex-1 px-3 py-1.5 rounded border border-white/15 text-xs text-white hover:bg-white/5 duration-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddBreakpoint}
                                className="flex-1 px-3 py-1.5 rounded bg-purple-400 text-xs text-white font-semibold hover:bg-purple-500 duration-200"
                            >
                                Add Breakpoint
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
