import { TbBorderCorners, TbRadiusTopLeft, TbRadiusTopRight, TbRadiusBottomRight, TbRadiusBottomLeft, TbBorderLeft, TbBorderRight, TbBorderBottom, TbBorderTop } from "react-icons/tb";
import { BiRectangle } from "react-icons/bi";
import { useState, useRef, useEffect } from "react";
import { IoMdClose } from "react-icons/io";
import { TfiLayoutLineSolid, TfiLineDashed, TfiLineDotted } from "react-icons/tfi";
import { useTailwindClasses } from "../../../hook/useTailwindClasses";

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

export default function Borders({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string }) {
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);
    const colorPickerRef = useRef<HTMLInputElement>(null);

    const [radiusTrigger, setRadiusTrigger] = useState(false);
    const [borderTrigger, setBorderTrigger] = useState(false);
    const [borderStyle, setBorderStyle] = useState("solid");
    const [borderColor, setBorderColor] = useState("#000000");
    const [colorPaletteOpen, setColorPaletteOpen] = useState(false);

    // Radius state
    const [radiusAll, setRadiusAll] = useState("");
    const [radiusTL, setRadiusTL] = useState("");
    const [radiusTR, setRadiusTR] = useState("");
    const [radiusBL, setRadiusBL] = useState("");
    const [radiusBR, setRadiusBR] = useState("");
    const [radiusUnit, setRadiusUnit] = useState(units?.[0] || "px");

    // Border state
    const [borderAll, setBorderAll] = useState("");
    const [borderT, setBorderT] = useState("");
    const [borderL, setBorderL] = useState("");
    const [borderR, setBorderR] = useState("");
    const [borderB, setBorderB] = useState("");
    const [borderUnit, setBorderUnit] = useState(units?.[0] || "px");

    // Extract value from class like "border-[10px]" or "rounded-[20px]"
    const extractValue = (className: string) => {
        const match = className.match(/\[(.+?)\]/);
        return match ? match[1].replace(/px|%|em|rem|vw|vh|#[0-9A-Fa-f]{6}/g, "") : "";
    };

    // Filter classes by breakpoint and state prefix
    const filterByBreakpoint = (classesToFilter: string[]): string[] => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType);
        if (bpPrefix) {
            return classesToFilter.filter(c => c.startsWith(bpPrefix));
        } else {
            return classesToFilter.filter(c => !c.match(/^(min-|max-|hover:)/));
        }
    };

    // Strip breakpoint prefix from class name
    const stripBreakpointPrefix = (className: string): string => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType);
        if (bpPrefix && className.startsWith(bpPrefix)) {
            return className.substring(bpPrefix.length);
        }
        return className;
    };

    // Load existing styles on element selection or breakpoint change
    useEffect(() => {
        if (!selectedData?.elementId) {
            setRadiusAll("");
            setRadiusTL("");
            setRadiusTR("");
            setRadiusBL("");
            setRadiusBR("");
            setRadiusUnit(units?.[0] || "px");
            setBorderAll("");
            setBorderT("");
            setBorderL("");
            setBorderR("");
            setBorderB("");
            setBorderUnit(units?.[0] || "px");
            setBorderColor("#000000");
            setBorderStyle("solid");
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Load radius values
        const radiusAllClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("rounded-["));
        const radiusTLClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("rounded-tl-["));
        const radiusTRClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("rounded-tr-["));
        const radiusBLClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("rounded-bl-["));
        const radiusBRClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("rounded-br-["));

        if (radiusAllClass && !radiusTLClass && !radiusTRClass && !radiusBLClass && !radiusBRClass) {
            const val = extractValue(stripBreakpointPrefix(radiusAllClass));
            setRadiusAll(val);
            setRadiusTL("");
            setRadiusTR("");
            setRadiusBL("");
            setRadiusBR("");
        } else {
            setRadiusAll("");
            setRadiusTL(radiusTLClass ? extractValue(stripBreakpointPrefix(radiusTLClass)) : "");
            setRadiusTR(radiusTRClass ? extractValue(stripBreakpointPrefix(radiusTRClass)) : "");
            setRadiusBL(radiusBLClass ? extractValue(stripBreakpointPrefix(radiusBLClass)) : "");
            setRadiusBR(radiusBRClass ? extractValue(stripBreakpointPrefix(radiusBRClass)) : "");
        }

        // Load border values - support any unit type (px, em, rem, %, etc)
        const borderAllClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            // Match: border-[VALUE{unit}] 
            return detectBorderClassType(c) === 'width' && stripped.match(/^border-\[\d+/);
        });
        const borderTClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return detectBorderClassType(c) === 'width' && stripped.match(/^border-t-\[\d+/);
        });
        const borderLClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return detectBorderClassType(c) === 'width' && stripped.match(/^border-l-\[\d+/);
        });
        const borderRClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return detectBorderClassType(c) === 'width' && stripped.match(/^border-r-\[\d+/);
        });
        const borderBClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return detectBorderClassType(c) === 'width' && stripped.match(/^border-b-\[\d+/);
        });

        if (borderAllClass && !borderTClass && !borderLClass && !borderRClass && !borderBClass) {
            const val = extractValue(stripBreakpointPrefix(borderAllClass));
            setBorderAll(val);
            setBorderT("");
            setBorderL("");
            setBorderR("");
            setBorderB("");
        } else {
            setBorderAll("");
            setBorderT(borderTClass ? extractValue(stripBreakpointPrefix(borderTClass)) : "");
            setBorderL(borderLClass ? extractValue(stripBreakpointPrefix(borderLClass)) : "");
            setBorderR(borderRClass ? extractValue(stripBreakpointPrefix(borderRClass)) : "");
            setBorderB(borderBClass ? extractValue(stripBreakpointPrefix(borderBClass)) : "");
        }

        // Load border style
        const borderNoneClass = filteredClasses.find(c => stripBreakpointPrefix(c) === "border-none");
        const borderDashedClass = filteredClasses.find(c => stripBreakpointPrefix(c) === "border-dashed");
        const borderDottedClass = filteredClasses.find(c => stripBreakpointPrefix(c) === "border-dotted");
        const borderSolidClass = filteredClasses.find(c => stripBreakpointPrefix(c) === "border-solid");

        if (borderNoneClass) {
            setBorderStyle("none");
            // Clear all border values when border-none is set
            setBorderAll("");
            setBorderT("");
            setBorderL("");
            setBorderR("");
            setBorderB("");
        } else if (borderDashedClass) {
            setBorderStyle("dashed");
        } else if (borderDottedClass) {
            setBorderStyle("dotted");
        } else if (borderSolidClass) {
            setBorderStyle("solid");
        } else {
            // If no style is explicitly set, default to solid if there are border values
            if (borderAllClass || borderTClass || borderLClass || borderRClass || borderBClass) {
                setBorderStyle("solid");
            }
        }

        // Load border color
        const borderColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^border-\[#[0-9A-Fa-f]{6}\]$/);
        });
        if (borderColorClass) {
            const colorMatch = stripBreakpointPrefix(borderColorClass).match(/\[#[0-9A-Fa-f]{6}\]/);
            if (colorMatch) {
                const color = colorMatch[0].replace(/\[|\]/g, "");
                setBorderColor(color);
            }
        }
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Helper: Detect what type of border class this is (width, color, or style)
    // NOTE: Colors are ALWAYS in bracket notation: border-[#RRGGBB], never Tailwind color classes
    const detectBorderClassType = (borderClass: string): 'width' | 'color' | 'style' | 'none' => {
        const stripped = stripBreakpointPrefix(borderClass);

        // Check for color: ALWAYS bracket notation like border-[#000000] or border-t-[#000000]
        if (stripped.match(/^border(-[tlrb])?-\[#[0-9A-Fa-f]{6}\]$/)) {
            return 'color';
        }

        // Check for width: border-[10px] or border-t-[10px] (any unit like em, rem, %, etc)
        if (stripped.match(/^border(-[tlrb])?-\[\d+[a-z%]+\]$/)) {
            return 'width';
        }

        // Check for style: border-solid, border-dashed, border-dotted, border-none
        if (stripped.match(/^border-(solid|dashed|dotted|none)$/)) {
            return 'style';
        }

        return 'none';
    };

    // Helper: Get all existing border classes grouped by type
    const getBorderClassesByType = (classesToCheck: string[]): { width: string[], color: string[], style: string[] } => {
        const result: { width: string[]; color: string[]; style: string[] } = { width: [], color: [], style: [] };

        classesToCheck.forEach(c => {
            const type = detectBorderClassType(c);
            if (type === 'width') result.width.push(c);
            else if (type === 'color') result.color.push(c);
            else if (type === 'style') result.style.push(c);
        });

        return result;
    };

    // Helper: Remove only width classes and preserve color/style
    const removeWidthClasses = (classes: string[], simpleRemove: string[] = []) => {
        if (!selectedData?.elementId) return;

        const classes_list = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes_list);
        const borderClasses = getBorderClassesByType(filteredClasses);

        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Remove all width classes
        borderClasses.width.forEach(widthClass => {
            simpleClassesToRemove.push(widthClass);
        });

        // Preserve color and style
        borderClasses.color.forEach(colorClass => {
            stylesToAdd.push(colorClass);
        });
        borderClasses.style.forEach(styleClass => {
            stylesToAdd.push(styleClass);
        });

        // Add any additional classes to remove
        simpleRemove.forEach(cls => {
            simpleClassesToRemove.push(cls);
        });

        if (simpleClassesToRemove.length > 0 || stylesToAdd.length > 0) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: stylesToAdd.length > 0 ? stylesToAdd : [],
                simpleClassesToRemove: simpleClassesToRemove.length > 0 ? simpleClassesToRemove : undefined
            });
        }
    };

    const applyRadiusStyle = (allValue?: string, tlValue?: string, trValue?: string, blValue?: string, brValue?: string, unit?: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Use provided values or fall back to current state
        const allVal = allValue !== undefined ? allValue : radiusAll;
        const tlVal = tlValue !== undefined ? tlValue : radiusTL;
        const trVal = trValue !== undefined ? trValue : radiusTR;
        const blVal = blValue !== undefined ? blValue : radiusBL;
        const brVal = brValue !== undefined ? brValue : radiusBR;
        const unitVal = unit || radiusUnit;

        // Get existing classes to remove
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Check if values are not empty (including "0" as valid)
        const hasIndividualSides = tlVal || trVal || blVal || brVal;
        const hasAllSides = allVal;

        if (hasAllSides && !hasIndividualSides) {
            // All sides mode - only add if value is not empty
            stylesToAdd.push(`${prefix}rounded-[${allVal}${unitVal}]`);
            // Remove individual side classes
            filteredClasses.forEach(c => {
                const stripped = stripBreakpointPrefix(c);
                if (stripped.match(/^rounded-(tl|tr|bl|br)-\[/)) {
                    simpleClassesToRemove.push(c);
                }
            });
        } else if (hasIndividualSides) {
            // Individual sides mode - remove all-sides class
            filteredClasses.forEach(c => {
                const stripped = stripBreakpointPrefix(c);
                if (stripped.match(/^rounded-\[\d+[a-z%]+\]$/) && !stripped.match(/-(tl|tr|bl|br)-/)) {
                    simpleClassesToRemove.push(c);
                }
            });

            // Add individual sides if value is not empty (including "0")
            if (tlVal) stylesToAdd.push(`${prefix}rounded-tl-[${tlVal}${unitVal}]`);
            if (trVal) stylesToAdd.push(`${prefix}rounded-tr-[${trVal}${unitVal}]`);
            if (blVal) stylesToAdd.push(`${prefix}rounded-bl-[${blVal}${unitVal}]`);
            if (brVal) stylesToAdd.push(`${prefix}rounded-br-[${brVal}${unitVal}]`);
        } else {
            // No values set - remove all radius classes
            filteredClasses.forEach(c => {
                const stripped = stripBreakpointPrefix(c);
                if (stripped.match(/^rounded(-[tlrb])?-\[/)) {
                    simpleClassesToRemove.push(c);
                }
            });
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: simpleClassesToRemove.length > 0 ? simpleClassesToRemove : undefined
        });
    };

    const applyBorderColor = (color?: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const colorToApply = color || borderColor;
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);
        const borderClasses = getBorderClassesByType(filteredClasses);

        // Only apply color if there's a border width (including "0")
        const hasBorderWidth = borderClasses.width.length > 0;

        if (hasBorderWidth && colorToApply) {
            // Explicitly remove only existing COLOR classes
            borderClasses.color.forEach(colorClass => {
                simpleClassesToRemove.push(colorClass);
            });

            // Add new color
            stylesToAdd.push(`${prefix}border-[${colorToApply}]`);

            // Preserve all existing width and style classes
            borderClasses.width.forEach(widthClass => {
                stylesToAdd.push(widthClass);
            });
            borderClasses.style.forEach(styleClass => {
                stylesToAdd.push(styleClass);
            });

            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd,
                simpleClassesToRemove: simpleClassesToRemove.length > 0 ? simpleClassesToRemove : undefined
            });
        }
    };

    const applyBorderStyle = (allValue?: string, tValue?: string, lValue?: string, rValue?: string, bValue?: string, unit?: string, style?: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        const allVal = allValue !== undefined ? allValue : borderAll;
        const tVal = tValue !== undefined ? tValue : borderT;
        const lVal = lValue !== undefined ? lValue : borderL;
        const rVal = rValue !== undefined ? rValue : borderR;
        const bVal = bValue !== undefined ? bValue : borderB;
        const unitVal = unit || borderUnit;
        const styleVal = style !== undefined ? style : borderStyle;

        // Get existing border classes and separate by type
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);
        const borderClasses = getBorderClassesByType(filteredClasses);

        // Helper to check if value is not empty (including "0" as valid)
        const hasValue = (val: string) => !!val;

        if (styleVal === "none") {
            stylesToAdd.push(`${prefix}border-none`);
            // Remove width classes when setting to none
            borderClasses.width.forEach(widthClass => {
                simpleClassesToRemove.push(widthClass);
            });
            // Remove conflicting style classes
            filteredClasses.forEach(c => {
                const stripped = stripBreakpointPrefix(c);
                if (stripped.match(/^border-(dashed|dotted|solid)$/)) {
                    simpleClassesToRemove.push(c);
                }
            });

            // Preserve color
            borderClasses.color.forEach(colorClass => {
                stylesToAdd.push(colorClass);
            });
        } else {
            // Determine if we have individual sides or all sides
            const hasIndividualSides = hasValue(tVal) || hasValue(lVal) || hasValue(rVal) || hasValue(bVal);
            const hasAllSides = hasValue(allVal);

            if (hasAllSides && !hasIndividualSides) {
                // All sides mode - remove individual classes
                filteredClasses.forEach(c => {
                    const stripped = stripBreakpointPrefix(c);
                    if (detectBorderClassType(c) === 'width' && stripped.match(/^border-[tlrb]-\[/)) {
                        simpleClassesToRemove.push(c);
                    }
                });
                stylesToAdd.push(`${prefix}border-[${allVal}${unitVal}]`);
            } else if (hasIndividualSides) {
                // Individual sides mode - remove all-sides class
                filteredClasses.forEach(c => {
                    const stripped = stripBreakpointPrefix(c);
                    if (detectBorderClassType(c) === 'width' && stripped.match(/^border-\[\d+/)) {
                        simpleClassesToRemove.push(c);
                    }
                });

                if (hasValue(tVal)) stylesToAdd.push(`${prefix}border-t-[${tVal}${unitVal}]`);
                if (hasValue(lVal)) stylesToAdd.push(`${prefix}border-l-[${lVal}${unitVal}]`);
                if (hasValue(rVal)) stylesToAdd.push(`${prefix}border-r-[${rVal}${unitVal}]`);
                if (hasValue(bVal)) stylesToAdd.push(`${prefix}border-b-[${bVal}${unitVal}]`);
            } else {
                // No values - remove all width classes
                borderClasses.width.forEach(widthClass => {
                    simpleClassesToRemove.push(widthClass);
                });
            }

            // Remove ALL conflicting border style classes (including border-none)
            const allStyleClasses = ["border-dashed", "border-dotted", "border-solid", "border-none"];
            allStyleClasses.forEach(styleClass => {
                filteredClasses.forEach(c => {
                    const stripped = stripBreakpointPrefix(c);
                    if (stripped === styleClass && styleClass !== `border-${styleVal}`) {
                        simpleClassesToRemove.push(c);
                    }
                });
            });

            if (styleVal === "dashed") {
                stylesToAdd.push(`${prefix}border-dashed`);
            } else if (styleVal === "dotted") {
                stylesToAdd.push(`${prefix}border-dotted`);
            }

            // Preserve existing color
            borderClasses.color.forEach(colorClass => {
                stylesToAdd.push(colorClass);
            });
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: simpleClassesToRemove.length > 0 ? simpleClassesToRemove : undefined
        });
    };

    return (
        <div className="p-2 space-y-2">
            <div className="flex items-center gap-2">
                <p className="text-xs font-semibold">Radius</p>
                <div className="flex items-center gap-1">
                    <BiRectangle
                        onClick={() => setRadiusTrigger(false)}
                        className={`text-gray-500 hover:text-white hover:bg-white/10 p-0.5 rounded cursor-pointer ${!radiusTrigger && 'text-white bg-white/10'}`}
                        size={18}
                    />
                    <TbBorderCorners
                        onClick={() => setRadiusTrigger(true)}
                        className={`text-gray-500 hover:text-white hover:bg-white/10 p-0.5 rounded cursor-pointer ${radiusTrigger && 'text-white bg-white/10'}`}
                        size={18}
                    />
                </div>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                    <input
                        className="outline-none w-[68px] bg-transparent text-white"
                        type="number"
                        placeholder="0"
                        value={radiusAll}
                        onChange={(e) => {
                            const val = e.target.value;
                            setRadiusAll(val);
                            applyRadiusStyle(val, undefined, undefined, undefined, undefined, radiusUnit);
                        }}
                    />
                    <select
                        className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={radiusUnit}
                        onChange={(e) => {
                            const newUnit = e.target.value;
                            setRadiusUnit(newUnit);
                            applyRadiusStyle(radiusAll, radiusTL, radiusTR, radiusBL, radiusBR, newUnit);
                        }}
                    >
                        {units.map((unit) => (
                            <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                {unit}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {radiusTrigger && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                    <div className="flex items-center gap-1">
                        <TbRadiusTopLeft className="text-white/60 flex-shrink-0" size={16} />
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                            <input
                                className="outline-none w-[46px] bg-transparent text-white"
                                type="number"
                                placeholder="0"
                                value={radiusTL}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setRadiusTL(val);
                                    applyRadiusStyle("", val, radiusTR, radiusBL, radiusBR, radiusUnit);
                                }}
                            />
                            <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={radiusUnit}
                                onChange={(e) => {
                                    const newUnit = e.target.value;
                                    setRadiusUnit(newUnit);
                                    applyRadiusStyle("", radiusTL, radiusTR, radiusBL, radiusBR, newUnit);
                                }}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <TbRadiusTopRight className="text-white/60 flex-shrink-0" size={16} />
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                            <input
                                className="outline-none w-[46px] bg-transparent text-white"
                                type="number"
                                placeholder="0"
                                value={radiusTR}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setRadiusTR(val);
                                    applyRadiusStyle("", radiusTL, val, radiusBL, radiusBR, radiusUnit);
                                }}
                            />
                            <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={radiusUnit}
                                onChange={(e) => {
                                    const newUnit = e.target.value;
                                    setRadiusUnit(newUnit);
                                    applyRadiusStyle("", radiusTL, radiusTR, radiusBL, radiusBR, newUnit);
                                }}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <TbRadiusBottomLeft className="text-white/60 flex-shrink-0" size={16} />
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                            <input
                                className="outline-none w-[46px] bg-transparent text-white"
                                type="number"
                                placeholder="0"
                                value={radiusBL}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setRadiusBL(val);
                                    applyRadiusStyle("", radiusTL, radiusTR, val, radiusBR, radiusUnit);
                                }}
                            />
                            <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={radiusUnit}
                                onChange={(e) => {
                                    const newUnit = e.target.value;
                                    setRadiusUnit(newUnit);
                                    applyRadiusStyle("", radiusTL, radiusTR, radiusBL, radiusBR, newUnit);
                                }}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <TbRadiusBottomRight className="text-white/60 flex-shrink-0" size={16} />
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                            <input
                                className="outline-none w-[46px] bg-transparent text-white"
                                type="number"
                                placeholder="0"
                                value={radiusBR}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setRadiusBR(val);
                                    applyRadiusStyle("", radiusTL, radiusTR, radiusBL, val, radiusUnit);
                                }}
                            />
                            <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                value={radiusUnit}
                                onChange={(e) => {
                                    const newUnit = e.target.value;
                                    setRadiusUnit(newUnit);
                                    applyRadiusStyle("", radiusTL, radiusTR, radiusBL, radiusBR, newUnit);
                                }}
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
            )}

            <div className="flex items-center gap-2">
                <p className="text-xs font-semibold">Border</p>
                <div className="flex items-center gap-1">
                    <BiRectangle
                        onClick={() => setBorderTrigger(false)}
                        className={`text-gray-500 hover:text-white hover:bg-white/10 p-0.5 rounded cursor-pointer ${!borderTrigger && 'text-white bg-white/10'}`}
                        size={18}
                    />
                    <TbBorderCorners
                        onClick={() => setBorderTrigger(true)}
                        className={`text-gray-500 hover:text-white hover:bg-white/10 p-0.5 rounded cursor-pointer ${borderTrigger && 'text-white bg-white/10'}`}
                        size={18}
                    />
                </div>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                    <input
                        className="outline-none w-[68px] bg-transparent text-white"
                        type="number"
                        placeholder="0"
                        value={borderAll}
                        onChange={(e) => {
                            const val = e.target.value;
                            setBorderAll(val);
                            applyBorderStyle(val, undefined, undefined, undefined, undefined, borderUnit);
                        }}
                    />
                    <select
                        className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={borderUnit}
                        onChange={(e) => {
                            const newUnit = e.target.value;
                            setBorderUnit(newUnit);
                            applyBorderStyle(borderAll, borderT, borderL, borderR, borderB, newUnit);
                        }}
                    >
                        {units.map((unit) => (
                            <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                {unit}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {borderTrigger && (
                <>
                    <div className="grid grid-cols-2 gap-4 mt-2">
                        <div className="flex items-center gap-1 col-span-2 px-12">
                            <TbBorderTop className="text-white/60 flex-shrink-0" size={16} />
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                                <input
                                    className="outline-none w-[46px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                    value={borderT}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setBorderT(val);
                                        applyBorderStyle(undefined, val, borderL, borderR, borderB, borderUnit);
                                    }}
                                />
                                <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={borderUnit}
                                    onChange={(e) => {
                                        const newUnit = e.target.value;
                                        setBorderUnit(newUnit);
                                        applyBorderStyle(undefined, borderT, borderL, borderR, borderB, newUnit);
                                    }}
                                >
                                    {units.map((unit) => (
                                        <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                            {unit}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <TbBorderLeft className="text-white/60 flex-shrink-0" size={16} />
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                                <input
                                    className="outline-none w-[46px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                    value={borderL}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setBorderL(val);
                                        applyBorderStyle(undefined, borderT, val, borderR, borderB, borderUnit);
                                    }}
                                />
                                <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={borderUnit}
                                    onChange={(e) => {
                                        const newUnit = e.target.value;
                                        setBorderUnit(newUnit);
                                        applyBorderStyle(undefined, borderT, borderL, borderR, borderB, newUnit);
                                    }}
                                >
                                    {units.map((unit) => (
                                        <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                            {unit}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <TbBorderRight className="text-white/60 flex-shrink-0" size={16} />
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                                <input
                                    className="outline-none w-[46px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                    value={borderR}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setBorderR(val);
                                        applyBorderStyle(undefined, borderT, borderL, val, borderB, borderUnit);
                                    }}
                                />
                                <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={borderUnit}
                                    onChange={(e) => {
                                        const newUnit = e.target.value;
                                        setBorderUnit(newUnit);
                                        applyBorderStyle(undefined, borderT, borderL, borderR, borderB, newUnit);
                                    }}
                                >
                                    {units.map((unit) => (
                                        <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                            {unit}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-1 col-span-2 px-12">
                            <TbBorderBottom className="text-white/60 flex-shrink-0" size={16} />
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15">
                                <input
                                    className="outline-none w-[46px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                    value={borderB}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setBorderB(val);
                                        applyBorderStyle(undefined, borderT, borderL, borderR, val, borderUnit);
                                    }}
                                />
                                <select className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={borderUnit}
                                    onChange={(e) => {
                                        const newUnit = e.target.value;
                                        setBorderUnit(newUnit);
                                        applyBorderStyle(undefined, borderT, borderL, borderR, borderB, newUnit);
                                    }}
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
                </>
            )}

            <div className="flex items-center gap-2">
                <p className="text-xs font-semibold flex-shrink-0 min-w-[85px]">Border Style</p>
                <select
                    className="text-xs w-full cursor-pointer border rounded  cursor-pointer p-1 outline-none bg-black/60 border-white/15 text-white"
                    value={borderStyle}
                    onChange={(e) => {
                        const newStyle = e.target.value;
                        setBorderStyle(newStyle);
                        applyBorderStyle(
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            newStyle
                        );
                    }}
                >
                    <option value="none" className="bg-[#18181B] text-white">
                        None
                    </option>
                    <option value="solid" className="bg-[#18181B] text-white">
                        Solid
                    </option>
                    <option value="dashed" className="bg-[#18181B] text-white">
                        Dashed
                    </option>
                    <option value="dotted" className="bg-[#18181B] text-white">
                        Dotted
                    </option>
                </select>
            </div>


            <div className="flex items-center gap-2">
                <p className="text-xs font-semibold flex-shrink-0 min-w-[85px]">Border Color</p>
                <div onClick={() => setColorPaletteOpen(!colorPaletteOpen)} className="w-full mx-auto flex items-center justify-start gap-2 border bg-black/60 rounded p-1 border-white/15 cursor-pointer hover:border-white/30">
                    <div style={{ backgroundColor: borderColor || "#000000" }} className={`border-white/15 border w-4 h-4 rounded-[3px] flex-shrink-0`}></div>
                    <p className="text-xs text-white/70">{borderColor}</p>
                </div>
                <input
                    ref={colorPickerRef}
                    type="color"
                    value={borderColor}
                    onChange={(e) => {
                        setBorderColor(e.target.value);
                        applyBorderColor(e.target.value);
                    }}
                    className="cursor-pointer w-6 h-6"
                />
            </div>

            {colorPaletteOpen && (
                <div className="mt-2 p-3 bg-black/40 border border-white/15 rounded space-y-2">
                    <p className="text-xs font-semibold text-gray-300 mb-2">Color Palette</p>
                    <div className="grid grid-cols-6 gap-2">
                        {['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52B788'].map((color) => (
                            <div
                                key={color}
                                onClick={() => {
                                    setBorderColor(color);
                                    applyBorderColor(color);
                                    setColorPaletteOpen(false);
                                }}
                                style={{ backgroundColor: color }}
                                className="w-8 h-8 rounded cursor-pointer hover:scale-110 transition-transform border border-white/20"
                                title={color}
                            />
                        ))}
                    </div>
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-white/10">
                        <p className="text-xs text-gray-400">HEX:</p>
                        <input
                            type="text"
                            value={borderColor}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val.match(/^#[0-9A-F]{6}$/i) || val === "") {
                                    setBorderColor(val);
                                    if (val.match(/^#[0-9A-F]{6}$/i)) {
                                        applyBorderStyle();
                                    }
                                }
                            }}
                            placeholder="#000000"
                            className="outline-none bg-black/60 border border-white/15 rounded px-2 py-1 text-xs text-white placeholder:text-gray-600 w-full"
                        />
                    </div>
                </div>
            )}
        </div>
    )
}