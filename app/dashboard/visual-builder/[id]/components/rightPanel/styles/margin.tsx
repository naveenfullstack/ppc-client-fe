import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { VscArrowBoth } from "react-icons/vsc";
import { IoLinkOutline } from "react-icons/io5";

// Helper function to generate breakpoint prefix
const getBreakpointPrefix = (breakpoint?: any): string => {
    if (!breakpoint || breakpoint.id === "desktop") {
        return "";
    }

    const conditions = [];
    if (breakpoint.minWidth) conditions.push(`min-[${breakpoint.minWidth}px]`);
    if (breakpoint.maxWidth) conditions.push(`max-[${breakpoint.maxWidth}px]`);

    return conditions.length > 0 ? `${conditions.join(":")}:` : "";
};

export default function Margin({ units, selectedData, editorRef, activeBreakpoint }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any }) {
    const [marginUnit, setMarginUnit] = useState("px");
    const [individualMargin, setIndividualMargin] = useState({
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
     * "10" + "px" -> "m-[10px]"
     * "20" + "%" -> "m-[20%]"
     */
    const valueToTailwindClass = (value: string, unit: string, prefix: string = 'm'): string => {
        if (!value) return '';
        return `${prefix}-[${value}${unit}]`;
    };

    /**
     * Filter classes by current breakpoint
     * Only show styles for the selected breakpoint
     */
    const filterByBreakpoint = (classes: string[], breakpoint?: any): string[] => {
        const bpPrefix = getBreakpointPrefix(breakpoint);
        
        return classes.filter(cls => {
            if (bpPrefix === "") {
                // Desktop - show only classes WITHOUT breakpoint prefix
                return !/^(min-\[|max-\[)/.test(cls);
            } else {
                // Specific breakpoint - show only classes WITH this breakpoint prefix
                return cls.startsWith(bpPrefix);
            }
        });
    };

    /**
     * Strip breakpoint prefix from class name for display
     * e.g., "max-[769px]:mt-[10px]" -> "mt-[10px]"
     */
    const stripBreakpointPrefix = (className: string): string => {
        return className.replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '');
    };

    /**
     * Load margin values from element's Tailwind classes
     */
    useEffect(() => {
        if (!selectedData?.elementId) {
            setIndividualMargin({ top: "", right: "", bottom: "", left: "" });
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);
        
        // Filter classes by current breakpoint
        const filteredClasses = filterByBreakpoint(classes, activeBreakpoint);

        // Extract value from class like "m-[10px]" -> "10"
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$/);
            return match ? match[1].replace(/px|%/, "") : "";
        };

        // Strip breakpoint prefix before searching
        const cleanedClasses = filteredClasses.map(stripBreakpointPrefix);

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
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint]);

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
        } else if (paddingVertical && (side === "top" || side === "bottom")) {
            // Update top and bottom
            setIndividualMargin(prev => ({
                ...prev,
                top: value,
                bottom: value
            }));
        } else if (paddingHorizontal && (side === "left" || side === "right")) {
            // Update left and right
            setIndividualMargin(prev => ({
                ...prev,
                left: value,
                right: value
            }));
        } else {
            // Update single side
            setIndividualMargin(prev => ({ ...prev, [side]: value }));
        }
    };

    // Apply margin to element - called on blur or Enter
    const applyMargin = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        const stylesToAdd: string[] = [];

        const map = {
            top: 'mt',
            right: 'mr',
            bottom: 'mb',
            left: 'ml'
        };

        if (allSidesSame) {
            const val = individualMargin.top;
            if (val) {
                Object.values(map).forEach(prefix => {
                    stylesToAdd.push(`${bpPrefix}${prefix}-[${val}${marginUnit}]`);
                });
            }
        } else {
            (Object.keys(map) as (keyof typeof map)[]).forEach(side => {
                const val = individualMargin[side];
                if (val) {
                    stylesToAdd.push(`${bpPrefix}${map[side]}-[${val}${marginUnit}]`);
                }
            });
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: ['mt', 'mr', 'mb', 'ml']
        });
    };

    // Handle blur and Enter key
    const handleMarginBlur = (side: keyof typeof individualMargin) => {
        applyMargin();
    };

    const handleMarginKeyDown = (side: keyof typeof individualMargin, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            applyMargin();
        }
    };

    // Handle unit change
    const handleUnitChange = (newUnit: string) => {
        setMarginUnit(newUnit);
        // Reapply with new unit
        if (selectedData?.elementId && (individualMargin.top || individualMargin.right || individualMargin.bottom || individualMargin.left)) {
            setTimeout(() => applyMargin(), 0);
        }
    };

    return (
        <>
            <div className="px-2 my-2 space-y-2">
                <p className="text-xs font-semibold">Margin</p>

                <div className="bg-[#27272A] py-2 w-full rounded border border-white/15 p-1 space-y-2 relative">
                    <IoLinkOutline onClick={toggleallSidesSame} className={`${allSidesSame && 'text-purple-400'} text-lg hover:text-purple-400 absolute top-2 right-2`} />
                    <select
                        onChange={(e) => handleUnitChange(e.target.value)}
                        className={`text-xs cursor-pointer absolute top-2 right-9 bg-transparent border-0 outline-none appearance-none ${marginUnit === 'px' ? 'text-purple-400' : 'text-gray-400 hover:text-white'}`}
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
                                onChange={(e) => handleMarginChange("top", e.target.value)}
                                onBlur={() => handleMarginBlur("top")}
                                onKeyDown={(e) => handleMarginKeyDown("top", e)}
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
                                    onChange={(e) => handleMarginChange("right", e.target.value)}
                                    onBlur={() => handleMarginBlur("right")}
                                    onKeyDown={(e) => handleMarginKeyDown("right", e)}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualMargin.right}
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
                                    onChange={(e) => handleMarginChange("left", e.target.value)}
                                    onBlur={() => handleMarginBlur("left")}
                                    onKeyDown={(e) => handleMarginKeyDown("left", e)}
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
                                onChange={(e) => handleMarginChange("bottom", e.target.value)}
                                onBlur={() => handleMarginBlur("bottom")}
                                onKeyDown={(e) => handleMarginKeyDown("bottom", e)}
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