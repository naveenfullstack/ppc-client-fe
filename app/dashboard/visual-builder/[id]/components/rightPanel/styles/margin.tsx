import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { IoLinkOutline } from "react-icons/io5";

// Helper function to generate breakpoint prefix
const getBreakpointPrefix = (breakpoint?: any, stateType: string = "state"): string => {
    let prefix = "";

    if (!breakpoint || breakpoint.id === "desktop") {
        prefix = "";
    } else {
        const conditions = [];
        if (breakpoint.minWidth) conditions.push(`min-[${breakpoint.minWidth}px]`);
        if (breakpoint.maxWidth) conditions.push(`max-[${breakpoint.maxWidth}px]`);
        prefix = conditions.length > 0 ? `${conditions.join(":")}:` : "";
    }

    // Add hover state if selected
    if (stateType === "hover") {
        prefix += "hover:";
    }

    return prefix;
};

export default function Margin({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType?: string }) {
    const [marginUnit, setMarginUnit] = useState("px");
    const [marginAuto, setMarginAuto] = useState("none");
    const [individualMargin, setIndividualMargin] = useState({
        top: "",
        right: "",
        bottom: "",
        left: ""
    });
    const [allSidesSame, setAllSidesSame] = useState(true);

    // Use Tailwind classes hook
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);

    function toggleallSidesSame() {
        setAllSidesSame((prev) => !prev);
    }

    /**
     * Filter classes by current breakpoint and state type
     * Only show styles for the selected breakpoint and state
     */
    const filterByBreakpoint = (classes: string[], breakpoint?: any, state: string = "state"): string[] => {
        const bpPrefix = getBreakpointPrefix(breakpoint, state);

        if (bpPrefix === "") {
            // Desktop/state - show classes WITHOUT breakpoint or hover prefix
            return classes.filter(cls => !cls.match(/^(min-\[|max-\[|hover:)/));
        } else {
            // Specific breakpoint/state - show only classes WITH this prefix
            return classes.filter(cls => cls.startsWith(bpPrefix));
        }
    };

    /**
     * Strip breakpoint and hover prefix from class name for display
     * e.g., "max-[769px]:hover:mt-[10px]" -> "mt-[10px]"
     */
    const stripBreakpointPrefix = (className: string): string => {
        return className.replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?hover:/, '').replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '');
    };

    /**
     * Load margin values from element's Tailwind classes
     */
    useEffect(() => {
        if (!selectedData?.elementId) {
            setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            setMarginAuto("none");
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);

        // Filter classes by current breakpoint and state type
        const filteredClasses = filterByBreakpoint(classes, activeBreakpoint, stateType || "state");

        // Extract value from class like "m-[10px]" -> "10"
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$/);
            return match ? match[1].replace(/px|%/, "") : "";
        };

        // Strip breakpoint prefix before searching
        const cleanedClasses = filteredClasses.map(stripBreakpointPrefix);

        // Check for margin auto classes
        const hasMarginAuto = cleanedClasses.find(c => c === "m-auto");
        const hasMxAuto = cleanedClasses.find(c => c === "mx-auto");
        const hasMyAuto = cleanedClasses.find(c => c === "my-auto");

        if (hasMarginAuto) {
            setMarginAuto("m-auto");
            setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            setAllSidesSame(true);
        } else if (hasMxAuto) {
            setMarginAuto("mx-auto");
            setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            setAllSidesSame(true);
        } else if (hasMyAuto) {
            setMarginAuto("my-auto");
            setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            setAllSidesSame(true);
        } else {
            setMarginAuto("none");

            const top = cleanedClasses.find(c => c.startsWith("mt-["));
            const right = cleanedClasses.find(c => c.startsWith("mr-["));
            const bottom = cleanedClasses.find(c => c.startsWith("mb-["));
            const left = cleanedClasses.find(c => c.startsWith("ml-["));
            const all = cleanedClasses.find(c => c.startsWith("m-["));

            if (all && !top && !right && !bottom && !left) {
                // All sides same
                const val = extractValue(all);
                setIndividualMargin({ top: val, right: val, bottom: val, left: val });
                setAllSidesSame(true);
            } else if (top || right || bottom || left) {
                // Individual sides
                setIndividualMargin({
                    top: top ? extractValue(top) : "",
                    right: right ? extractValue(right) : "",
                    bottom: bottom ? extractValue(bottom) : "",
                    left: left ? extractValue(left) : ""
                });
                setAllSidesSame(false);
            } else {
                // No classes
                setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            }
        }
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Handle margin value change for any side
    const handleMarginChange = (side: keyof typeof individualMargin, value: string) => {
        // Update state
        if (allSidesSame) {
            // Update all sides
            setIndividualMargin({
                top: value,
                right: value,
                bottom: value,
                left: value
            });
        } else {
            // Update single side
            setIndividualMargin(prev => ({ ...prev, [side]: value }));
        }
    };

    // Helper to detect if a class has hover modifier (works for both desktop and breakpoint formats)
    const hasHoverModifier = (className: string): boolean => {
        // Check for hover: prefix (works for both "hover:mt-[10px]" and "max-[769px]:hover:mt-[10px]")
        return /hover:/.test(className);
    };

    // Apply margin auto classes
    const applyMarginAuto = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];

        // Collect only margin auto classes to remove (m-auto, mx-auto, my-auto)
        classes.forEach(cls => {
            const isHoverState = /hover:/.test(cls);
            const isCurrentState = stateType === 'hover' ? isHoverState : !isHoverState;

            // Use same breakpoint detection as filterByBreakpoint
            let isCurrentBreakpoint = false;
            if (bpPrefix === "") {
                // Desktop/state - show classes WITHOUT breakpoint or hover prefix
                isCurrentBreakpoint = !cls.match(/^(min-\[|max-\[|hover:)/);
            } else {
                // Specific breakpoint/state - show only classes WITH this prefix
                isCurrentBreakpoint = cls.startsWith(bpPrefix);
            }

            // Remove only margin auto classes (m-auto, mx-auto, my-auto)
            // Do NOT remove individual margin classes (mt-[], mr-[], mb-[], ml-[], m-[])
            if (isCurrentState && isCurrentBreakpoint) {
                if (/\b(m-auto|mx-auto|my-auto)\b/.test(cls)) {
                    classesToRemoveActual.push(cls);
                }
            }
        });

        const stylesToAdd: string[] = [];

        // Add the selected margin auto class if not 'none'
        if (value !== 'none') {
            stylesToAdd.push(`${bpPrefix}${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd: stylesToAdd.length > 0 ? stylesToAdd : [],
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });

        setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
    };

    // Apply margin to element - called immediately on change
    const applyMargin = (top?: string, right?: string, bottom?: string, left?: string, unit?: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const classesToRemove: string[] = [];

        const currentUnit = unit !== undefined ? unit : marginUnit;
        const topVal = top !== undefined ? top : individualMargin.top;
        const rightVal = right !== undefined ? right : individualMargin.right;
        const bottomVal = bottom !== undefined ? bottom : individualMargin.bottom;
        const leftVal = left !== undefined ? left : individualMargin.left;

        const map = {
            top: 'mt',
            right: 'mr',
            bottom: 'mb',
            left: 'ml'
        };

        if (allSidesSame) {
            const val = topVal;
            if (val) {
                Object.values(map).forEach(prefix => {
                    stylesToAdd.push(`${bpPrefix}${prefix}-[${val}${currentUnit}]`);
                });
                Object.values(map).forEach(prefix => classesToRemove.push(prefix));
            } else {
                Object.values(map).forEach(prefix => classesToRemove.push(prefix));
            }
        } else {
            (Object.keys(map) as (keyof typeof map)[]).forEach(side => {
                const val = side === 'top' ? topVal : side === 'right' ? rightVal : side === 'bottom' ? bottomVal : leftVal;
                if (val) {
                    stylesToAdd.push(`${bpPrefix}${map[side]}-[${val}${currentUnit}]`);
                    classesToRemove.push(map[side]);
                } else {
                    classesToRemove.push(map[side]);
                }
            });
        }

        // Build specific class patterns to remove based on current state/breakpoint
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        classes.forEach(cls => {
            const isHoverState = hasHoverModifier(cls);
            const isCurrentState = stateType === 'hover' ? isHoverState : !isHoverState;
            const isCurrentBreakpoint = activeBreakpoint?.id === 'desktop' ? !cls.match(/^(min-|max-)/) : cls.startsWith(getBreakpointPrefix(activeBreakpoint));

            if (isCurrentState && isCurrentBreakpoint && Object.values(map).some(p => cls.includes(`${p}-[`))) {
                classesToRemoveActual.push(cls);
            }
        });

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd: stylesToAdd.length > 0 ? stylesToAdd : [],
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    return (
        <>
            <div className="px-2 my-2 space-y-2">

                <div className="space-y-2">
                    <p className="text-xs">Margin Auto</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <select
                            value={marginAuto}
                            onChange={(e) => {
                                setMarginAuto(e.target.value);
                                applyMarginAuto(e.target.value);
                            }}
                            className={`text-xs cursor-pointer mt-[-4px] w-full bg-transparent border-0 p-1 pb-0 outline-none text-gray-400 hover:text-white`}
                        >
                            <option value="none" className="bg-[#18181B] text-white">None</option>
                            <option value="mx-auto" className="bg-[#18181B] text-white">Horizontal</option>
                            <option value="my-auto" className="bg-[#18181B] text-white">Vertical</option>
                            <option value="m-auto" className="bg-[#18181B] text-white">All sides</option>
                        </select>
                    </div>
                </div>

                <p className="text-xs font-semibold">Margin</p>

                <div className="bg-[#27272A] py-2 w-full rounded border border-white/15 p-1 space-y-2 relative">
                    <IoLinkOutline onClick={toggleallSidesSame} className={`${allSidesSame && 'text-purple-400'} text-lg hover:text-purple-400 absolute top-2 right-2`} />
                    <select
                        onChange={(e) => {
                            setMarginUnit(e.target.value);
                            applyMargin(individualMargin.top, individualMargin.right, individualMargin.bottom, individualMargin.left, e.target.value);
                        }}
                        className={`text-xs cursor-pointer absolute top-2 right-7 bg-transparent border-0 outline-none appearance-none ${marginUnit === 'px' ? '' : 'text-gray-400 hover:text-white'}`}
                        value={marginUnit}
                    >
                        {units.map((unit) => (
                            <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                {unit}
                            </option>
                        ))}
                    </select>
                    <div className="space-y-1">
                        <p className="text-center text-xs">Top</p>
                        <div className="max-w-[100px] mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => {
                                    handleMarginChange("top", e.target.value);
                                    applyMargin(e.target.value, individualMargin.right, individualMargin.bottom, individualMargin.left, marginUnit);
                                }}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualMargin.top}
                            />
                        </div>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Right</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => {
                                        handleMarginChange("right", e.target.value);
                                        applyMargin(individualMargin.top, e.target.value, individualMargin.bottom, individualMargin.left, marginUnit);
                                    }}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualMargin.right}
                                />
                            </div>
                        </div>

                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Left</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => {
                                        handleMarginChange("left", e.target.value);
                                        applyMargin(individualMargin.top, individualMargin.right, individualMargin.bottom, e.target.value, marginUnit);
                                    }}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualMargin.left}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <p className="text-center text-xs">Bottom</p>
                        <div className="max-w-[100px] flex items-center justify-between mx-auto border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => {
                                    handleMarginChange("bottom", e.target.value);
                                    applyMargin(individualMargin.top, individualMargin.right, e.target.value, individualMargin.left, marginUnit);
                                }}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualMargin.bottom}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}