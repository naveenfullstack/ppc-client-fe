import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { VscArrowBoth } from "react-icons/vsc";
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

export default function Padding({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType?: string }) {
    const [paddingUnit, setPaddingUnit] = useState("px");
    const [spacingUnit, setSpacingUnit] = useState("px");
    const [verticalSpacing, setVerticalSpacing] = useState("");
    const [horizontalSpacing, setHorizontalSpacing] = useState("");
    const [gapValue, setGapValue] = useState("");
    const [individualPadding, setIndividualPadding] = useState({
        top: "",
        right: "",
        bottom: "",
        left: ""
    });
    const [paddingHorizontal, setPaddingHorizontal] = useState(false);
    const [paddingVertical, setPaddingVertical] = useState(false);
    const [allSidesSame, setAllSidesSame] = useState(true);

    // Use Tailwind classes hook
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);

    function paddingYToggle() {
        setPaddingVertical((prev) => !prev);
    }

    function paddingXToggle() {
        setPaddingHorizontal((prev) => !prev);
    }

    function toggleallSidesSame() {
        setAllSidesSame((prev) => !prev);
    }

    /**
     * Always use custom Tailwind format with brackets
     * "10" + "px" -> "p-[10px]"
     * "20" + "%" -> "p-[20%]"
     */
    const valueToTailwindClass = (value: string, unit: string, prefix: string = 'p'): string => {
        if (!value) return '';
        return `${prefix}-[${value}${unit}]`;
    };

    /**
     * Load padding values from element's Tailwind classes
     * Filters by selected breakpoint prefix to show only relevant styles
     */
    useEffect(() => {
        if (!selectedData?.elementId) {
            setIndividualPadding({ top: "", right: "", bottom: "", left: "" });
            setVerticalSpacing("");
            setHorizontalSpacing("");
            setGapValue("");
            return;
        }

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);

        // Extract value from class like "p-[10px]" -> "10"
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$/);
            return match ? match[1].replace(/px|%|em|rem|vw|vh/, "") : "";
        };

        // Filter classes by breakpoint and state prefix
        // If breakpoint is active (has prefix), only match classes with that prefix
        // If breakpoint is desktop (no prefix), only match classes without prefix
        const filterByBreakpoint = (classesToFilter: string[]): string[] => {
            if (bpPrefix) {
                // Filter for this specific breakpoint and state
                return classesToFilter.filter(c => c.startsWith(bpPrefix));
            } else {
                // Desktop/state breakpoint - only classes WITHOUT any breakpoint or hover prefix
                return classesToFilter.filter(c => {
                    // Exclude classes that have any min/max or hover prefix
                    return !c.match(/^(min-|max-|hover:)/);
                });
            }
        };

        const filteredClasses = filterByBreakpoint(classes);

        // Extract the class name without the breakpoint prefix
        const stripBreakpointPrefix = (className: string): string => {
            if (bpPrefix && className.startsWith(bpPrefix)) {
                return className.substring(bpPrefix.length);
            }
            return className;
        };

        // Load padding values from filtered classes
        const top = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("pt-[");
        });
        const right = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("pr-[");
        });
        const bottom = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("pb-[");
        });
        const left = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("pl-[");
        });
        const all = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("p-[");
        });

        if (all && !top && !right && !bottom && !left) {
            // All sides same
            const val = extractValue(stripBreakpointPrefix(all));
            setIndividualPadding({ top: val, right: val, bottom: val, left: val });
            setAllSidesSame(true);
        } else if (top || right || bottom || left) {
            // Individual sides
            setIndividualPadding({
                top: top ? extractValue(stripBreakpointPrefix(top)) : "",
                right: right ? extractValue(stripBreakpointPrefix(right)) : "",
                bottom: bottom ? extractValue(stripBreakpointPrefix(bottom)) : "",
                left: left ? extractValue(stripBreakpointPrefix(left)) : ""
            });
            setAllSidesSame(false);
        } else {
            // No classes
            setIndividualPadding({ top: "", right: "", bottom: "", left: "" });
        }

        // Load spacing values
        const spaceY = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("space-y-[");
        });
        const spaceX = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("space-x-[");
        });
        const gap = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith("gap-[");
        });

        setVerticalSpacing(spaceY ? extractValue(stripBreakpointPrefix(spaceY)) : "");
        setHorizontalSpacing(spaceX ? extractValue(stripBreakpointPrefix(spaceX)) : "");
        setGapValue(gap ? extractValue(stripBreakpointPrefix(gap)) : "");
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Handle padding value change for any side
    const handlePaddingChange = (side: keyof typeof individualPadding, value: string) => {
        // Update state
        if (allSidesSame) {
            // Update all sides
            setIndividualPadding({
                top: value,
                right: value,
                bottom: value,
                left: value
            });
        } else if (paddingVertical && (side === "top" || side === "bottom")) {
            // Update top and bottom
            setIndividualPadding(prev => ({
                ...prev,
                top: value,
                bottom: value
            }));
        } else if (paddingHorizontal && (side === "left" || side === "right")) {
            // Update left and right
            setIndividualPadding(prev => ({
                ...prev,
                left: value,
                right: value
            }));
        } else {
            // Update single side
            setIndividualPadding(prev => ({ ...prev, [side]: value }));
        }
    };

    // Apply spacing to element
    const applySpacing = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const classesToRemove: string[] = [];

        if (verticalSpacing) {
            stylesToAdd.push(`${bpPrefix}space-y-[${verticalSpacing}${spacingUnit}]`);
        }

        if (horizontalSpacing) {
            stylesToAdd.push(`${bpPrefix}space-x-[${horizontalSpacing}${spacingUnit}]`);
        }

        if (gapValue) {
            stylesToAdd.push(`${bpPrefix}gap-[${gapValue}${spacingUnit}]`);
        }

        if (stylesToAdd.length === 0) return;

        // Build specific class patterns to remove based on current state/breakpoint
        const classes = getTailwindClasses(selectedData.elementId);
        classes.forEach(cls => {
            const isHoverState = cls.includes(':hover:');
            const isCurrentState = stateType === 'hover' ? isHoverState : !isHoverState;
            const isCurrentBreakpoint = activeBreakpoint?.id === 'desktop' ? !cls.match(/^(min-|max-)/) : cls.startsWith(getBreakpointPrefix(activeBreakpoint));
            
            if (isCurrentState && isCurrentBreakpoint && (cls.includes('space-y-[') || cls.includes('space-x-[') || cls.includes('gap-['))) {
                classesToRemove.push(cls);
            }
        });

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemove.length > 0 ? classesToRemove : ['space-y', 'space-x', 'gap']
        });
    };

    // Apply padding to element - called on blur or Enter
    const applyPadding = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const classesToRemove: string[] = [];

        const map = {
            top: 'pt',
            right: 'pr',
            bottom: 'pb',
            left: 'pl'
        };

        if (allSidesSame) {
            const val = individualPadding.top;
            if (val) {
                Object.values(map).forEach(prefix => {
                    stylesToAdd.push(`${bpPrefix}${prefix}-[${val}${paddingUnit}]`);
                });
            }
        } else if (paddingVertical) {
            ['top', 'bottom'].forEach((side) => {
                const val = individualPadding[side as keyof typeof individualPadding];
                if (val) {
                    stylesToAdd.push(`${bpPrefix}${map[side as keyof typeof map]}-[${val}${paddingUnit}]`);
                }
            });
        } else if (paddingHorizontal) {
            ['left', 'right'].forEach((side) => {
                const val = individualPadding[side as keyof typeof individualPadding];
                if (val) {
                    stylesToAdd.push(`${bpPrefix}${map[side as keyof typeof map]}-[${val}${paddingUnit}]`);
                }
            });
        } else {
            // update all sides individually (only ones with values)
            (Object.keys(map) as (keyof typeof map)[]).forEach(side => {
                const val = individualPadding[side];
                if (val) {
                    stylesToAdd.push(`${bpPrefix}${map[side]}-[${val}${paddingUnit}]`);
                }
            });
        }

        // Build specific class patterns to remove based on current state/breakpoint
        const classes = getTailwindClasses(selectedData.elementId);
        classes.forEach(cls => {
            const isHoverState = cls.includes(':hover:');
            const isCurrentState = stateType === 'hover' ? isHoverState : !isHoverState;
            const isCurrentBreakpoint = activeBreakpoint?.id === 'desktop' ? !cls.match(/^(min-|max-)/) : cls.startsWith(getBreakpointPrefix(activeBreakpoint));
            
            if (isCurrentState && isCurrentBreakpoint && Object.values(map).some(p => cls.includes(`${p}-[`))) {
                classesToRemove.push(cls);
            }
        });

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemove.length > 0 ? classesToRemove : Object.values(map)
        });
    };

    // Handle blur and Enter key for spacing
    const handleSpacingBlur = () => {
        applySpacing();
    };

    const handleSpacingKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            applySpacing();
        }
    };

    // Handle blur and Enter key
    const handlePaddingBlur = (side: keyof typeof individualPadding) => {
        applyPadding();
    };

    const handlePaddingKeyDown = (side: keyof typeof individualPadding, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            applyPadding();
        }
    };

    // Handle unit change
    const handleUnitChange = (newUnit: string) => {
        setPaddingUnit(newUnit);
        // Reapply with new unit
        if (selectedData?.elementId && (individualPadding.top || individualPadding.right || individualPadding.bottom || individualPadding.left)) {
            setTimeout(() => applyPadding(), 0);
        }
    };

    return (
        <>
            <div className="px-2 mt-2 space-y-2">
                <p className="text-xs font-semibold">Space between</p>

                <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                        <p className="text-xs">Vertical</p>
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => setVerticalSpacing(e.target.value)}
                                onBlur={handleSpacingBlur}
                                onKeyDown={handleSpacingKeyDown}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={verticalSpacing}
                            />
                            <select
                                onChange={(e) => setSpacingUnit(e.target.value)}
                                className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={spacingUnit}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs">Horizontal</p>
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => setHorizontalSpacing(e.target.value)}
                                onBlur={handleSpacingBlur}
                                onKeyDown={handleSpacingKeyDown}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={horizontalSpacing}
                            />
                            <select
                                onChange={(e) => setSpacingUnit(e.target.value)}
                                className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={spacingUnit}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2 col-span-2">
                        <p className="text-xs">Gap</p>
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => setGapValue(e.target.value)}
                                onBlur={handleSpacingBlur}
                                onKeyDown={handleSpacingKeyDown}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={gapValue}
                            />
                            <select
                                onChange={(e) => setSpacingUnit(e.target.value)}
                                className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={spacingUnit}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <p className="text-xs font-semibold">Padding</p>

                <div className="bg-[#27272A] py-2 w-full rounded border border-white/15 p-1 space-y-2 relative">
                    <IoLinkOutline onClick={toggleallSidesSame} className={`${allSidesSame && 'text-purple-400'} text-lg hover:text-purple-400 absolute top-2 right-2`} />
                    <select
                        onChange={(e) => handleUnitChange(e.target.value)}
                        className={`text-xs cursor-pointer absolute top-2 right-7 bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={paddingUnit}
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
                                onChange={(e) => handlePaddingChange("top", e.target.value)}
                                onBlur={() => handlePaddingBlur("top")}
                                onKeyDown={(e) => handlePaddingKeyDown("top", e)}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualPadding.top}
                            />
                        </div>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Right</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => handlePaddingChange("right", e.target.value)}
                                    onBlur={() => handlePaddingBlur("right")}
                                    onKeyDown={(e) => handlePaddingKeyDown("right", e)}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualPadding.right}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <VscArrowBoth onClick={paddingYToggle} className={`${paddingVertical && 'text-purple-400'} text-lg rotate-90 hover:text-purple-400`} />
                            <VscArrowBoth onClick={paddingXToggle} className={`${paddingHorizontal && 'text-purple-400'} text-lg hover:text-purple-400`} />
                        </div>

                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Left</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => handlePaddingChange("left", e.target.value)}
                                    onBlur={() => handlePaddingBlur("left")}
                                    onKeyDown={(e) => handlePaddingKeyDown("left", e)}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualPadding.left}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <p className="text-center text-xs">Bottom</p>
                        <div className="max-w-[100px] flex items-center justify-between mx-auto border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => handlePaddingChange("bottom", e.target.value)}
                                onBlur={() => handlePaddingBlur("bottom")}
                                onKeyDown={(e) => handlePaddingKeyDown("bottom", e)}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualPadding.bottom}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}