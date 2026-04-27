import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { useStates } from '../../../hook/useStates';
import { MdOutlineAlignHorizontalLeft, MdOutlineAlignHorizontalRight, MdOutlineAlignVerticalTop, MdAlignVerticalBottom, MdAlignHorizontalCenter } from "react-icons/md";

const DISPLAY_CLASSES = ['block', 'inline', 'inline-block', 'flex', 'grid', 'hidden'];
const POSITION_CLASSES = ['static', 'fixed', 'absolute', 'relative', 'sticky'];
const GRID_COLS_CLASSES = ['grid-cols-1', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4', 'grid-cols-5', 'grid-cols-6', 'grid-cols-7', 'grid-cols-8', 'grid-cols-9', 'grid-cols-10', 'grid-cols-11', 'grid-cols-12'];
const COL_SPAN_CLASSES = ['col-span-1', 'col-span-2', 'col-span-3', 'col-span-4', 'col-span-5', 'col-span-6', 'col-span-7', 'col-span-8', 'col-span-9', 'col-span-10', 'col-span-11', 'col-span-12'];
const FLEX_RELATED_CLASSES = ['flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse', 'flex-wrap', 'flex-wrap-reverse', 'flex-nowrap', 'justify-start', 'justify-end', 'justify-center', 'justify-between', 'justify-around', 'justify-evenly', 'items-start', 'items-end', 'items-center', 'items-baseline', 'items-stretch'];

const JUSTIFY_CONTENT_CLASSES = ['justify-start', 'justify-center', 'justify-end', 'justify-between', 'justify-around', 'justify-evenly'];
const ALIGN_ITEMS_CLASSES = ['items-start', 'items-center', 'items-end', 'items-baseline', 'items-stretch'];

// Helper to check if a class has hover prefix
const hasHoverPrefix = (className: string): boolean => {
    return className.includes('hover:');
};

// Helper to extract breakpoint prefix from class (everything before the property name)
const getClassBreakpointPrefix = (className: string): string => {
    const match = className.match(/^(((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?(hover:)?)?/);
    return match ? match[0] : "";
};

export default function Display({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType?: string }) {
    const [displayValue, setDisplayValue] = useState("block");
    const [positionValue, setPositionValue] = useState("static");
    const [gridType, setGridType] = useState("column");
    const [gridColumns, setGridColumns] = useState("");
    const [gridSpan, setGridSpan] = useState("");
    const [flexWrap, setFlexWrap] = useState("nowrap");
    const [flexDirection, setFlexDirection] = useState("row");
    const [justifyContent, setJustifyContent] = useState("justify-start");
    const [alignItems, setAlignItems] = useState("items-stretch");
    const [top, setTop] = useState("");
    const [bottom, setBottom] = useState("");
    const [left, setLeft] = useState("");
    const [right, setRight] = useState("");
    const [posUnit, setPosUnit] = useState("px");

    // Use Tailwind classes hook
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);
    const { getBreakpointPrefix, generateFilterRegex } = useStates();

    /**
     * Filter classes by current breakpoint and state type
     * Only show styles for the selected breakpoint and state
     */
    const filterByBreakpoint = (classes: string[], breakpoint?: any, state: string = "state"): string[] => {
        const bpPrefix = getBreakpointPrefix(breakpoint, state);

        if (bpPrefix === "") {
            // Desktop/state - show classes WITHOUT breakpoint or state prefix
            const filterRegex = generateFilterRegex(state);
            return classes.filter(cls => !filterRegex.test(cls));
        } else {
            // Specific breakpoint/state - show only classes WITH this prefix
            return classes.filter(cls => cls.startsWith(bpPrefix));
        }
    };

    /**
     * Strip breakpoint and hover prefix from class name for display
     * e.g., "max-[769px]:hover:flex" -> "flex"
     */
    const stripBreakpointPrefix = (className: string): string => {
        return className.replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?hover:/, '').replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '');
    };

    // Populate UI with current values whenever element changes
    useEffect(() => {
        if (!selectedData?.elementId || !editorRef?.current) {
            setDisplayValue("Select");
            setPositionValue("Select");
            setGridType("column");
            setGridColumns("");
            setGridSpan("");
            setFlexWrap("nowrap");
            setFlexDirection("row");
            setJustifyContent("justify-start");
            setAlignItems("items-stretch");
            setTop("");
            setBottom("");
            setLeft("");
            setRight("");
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);

        // Filter classes by current breakpoint and state type
        const filteredClasses = filterByBreakpoint(classes, activeBreakpoint, stateType || "state");
        const cleanedClasses = filteredClasses.map(stripBreakpointPrefix);

        // Find display class
        let foundDisplay = "Select";
        for (const displayClass of DISPLAY_CLASSES) {
            if (cleanedClasses.includes(displayClass)) {
                foundDisplay = displayClass;
                break;
            }
        }
        setDisplayValue(foundDisplay);

        // Find position class
        let foundPosition = "Select";
        for (const posClass of POSITION_CLASSES) {
            if (cleanedClasses.includes(posClass)) {
                foundPosition = posClass;
                break;
            }
        }

        // Extract value from bracket classes
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$/);
            return match ? match[1] : "";
        };

        // Extract numeric value and unit from position class like "top-[24px]" -> { value: "24", unit: "px" }
        const extractPositionValue = (className: string): { value: string, unit: string } => {
            const match = className.match(/\[(.+?)\]$/);
            if (match) {
                const fullValue = match[1];
                const unitMatch = fullValue.match(/^([\d.]+)([a-z%]+)$/);
                if (unitMatch) {
                    return { value: unitMatch[1], unit: unitMatch[2] };
                }
            }
            return { value: '', unit: 'px' };
        };

        // Find position offset classes
        const topClass = cleanedClasses.find(c => c.startsWith("top-["));
        const bottomClass = cleanedClasses.find(c => c.startsWith("bottom-["));
        const leftClass = cleanedClasses.find(c => c.startsWith("left-["));
        const rightClass = cleanedClasses.find(c => c.startsWith("right-["));

        // Load position offset values with proper unit extraction
        const topParsed = topClass ? extractPositionValue(topClass) : { value: '', unit: 'px' };
        const bottomParsed = bottomClass ? extractPositionValue(bottomClass) : { value: '', unit: 'px' };
        const leftParsed = leftClass ? extractPositionValue(leftClass) : { value: '', unit: 'px' };
        const rightParsed = rightClass ? extractPositionValue(rightClass) : { value: '', unit: 'px' };

        setTop(topParsed.value);
        setBottom(bottomParsed.value);
        setLeft(leftParsed.value);
        setRight(rightParsed.value);

        // Set unit from found values (use first non-empty value's unit)
        const foundUnit = topParsed.unit || bottomParsed.unit || leftParsed.unit || rightParsed.unit || 'px';
        setPosUnit(foundUnit);

        // Auto-set position to absolute if any offset exists but position is not set
        if ((topParsed.value || bottomParsed.value || leftParsed.value || rightParsed.value) && foundPosition === "Select") {
            foundPosition = "absolute";
        }
        setPositionValue(foundPosition);

        // Find grid-related classes
        const gridColsClass = cleanedClasses.find(c => GRID_COLS_CLASSES.some(gc => c.includes(gc)));
        const gridSpanClass = cleanedClasses.find(c => c.startsWith("col-span-"));
        
        // Extract number from grid-cols-{number}
        const gridColsValue = gridColsClass ? gridColsClass.match(/grid-cols-(\d+)/)?.[1] || "" : "";
        
        setGridColumns(gridColsValue);
        setGridSpan(gridSpanClass ? gridSpanClass.match(/col-span-(\d+)/)?.[1] || "" : "");

        // Find flex-related classes
        const flexWrapClass = cleanedClasses.find(c => c.startsWith("flex-wrap") || c.startsWith("flex-nowrap") || c.startsWith("flex-wrap-reverse"));
        const flexDirClass = cleanedClasses.find(c => c.startsWith("flex-row") || c.startsWith("flex-col") || c.startsWith("flex-row-reverse") || c.startsWith("flex-col-reverse"));

        if (flexWrapClass?.includes("wrap")) setFlexWrap("wrap");
        else if (flexWrapClass?.includes("wrap-reverse")) setFlexWrap("wrap-reverse");
        else setFlexWrap("nowrap");

        if (flexDirClass?.includes("flex-col")) setFlexDirection("col");
        else if (flexDirClass?.includes("flex-row-reverse")) setFlexDirection("row-reverse");
        else if (flexDirClass?.includes("flex-col-reverse")) setFlexDirection("col-reverse");
        else setFlexDirection("row");

        // Find justify-content class (horizontal alignment for flex-row)
        const foundJustify = cleanedClasses.find(c => JUSTIFY_CONTENT_CLASSES.includes(c));
        setJustifyContent(foundJustify || "justify-start");

        // Find align-items class (vertical alignment for flex-row)
        const foundAlignItems = cleanedClasses.find(c => ALIGN_ITEMS_CLASSES.includes(c));
        setAlignItems(foundAlignItems || "items-start");
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Apply display change
    const handleDisplayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        setDisplayValue(newValue);

        if (selectedData?.elementId) {
            let stylesToAdd: string[] = [];
            const simpleClassesToRemove: string[] = [];

            if (newValue !== 'Select') {
                const displayClass = newValue === 'none' ? 'hidden' : newValue;
                stylesToAdd = [bpPrefix ? `${bpPrefix}${displayClass}` : displayClass];
            }

            // Build specific class patterns to remove based on current state/breakpoint
            const classes = getTailwindClasses(selectedData.elementId);
            const classesToRemove: string[] = [];

            classes.forEach(cls => {
                // Check if this class has hover prefix
                const classHasHover = hasHoverPrefix(cls);
                // Get the breakpoint prefix this class has
                const classPrefix = getClassBreakpointPrefix(cls);

                // Determine if this class matches the current state (hover or not)
                const isCurrentState = stateType === 'hover' ? classHasHover : !classHasHover;

                // Check if breakpoint prefix matches current breakpoint/state
                const expectedPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
                const isPrefixMatch = classPrefix === expectedPrefix;

                // Strip ALL prefixes to check if it's a display class
                const classWithoutPrefixes = cls
                    .replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '') // Remove breakpoint
                    .replace(/^hover:/, ''); // Remove hover

                const isDisplayClass = DISPLAY_CLASSES.includes(classWithoutPrefixes);

                if (isCurrentState && isPrefixMatch && isDisplayClass) {
                    classesToRemove.push(cls);
                }
            });

            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd,
                simpleClassesToRemove: classesToRemove.length > 0 ? classesToRemove : DISPLAY_CLASSES,
                prefixesToRemove: newValue !== 'flex' && newValue !== 'Select' ? ['justify', 'items', 'flex'] : undefined
            });
        }
    };

    // Apply position change
    const handlePositionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        setPositionValue(newValue);

        if (selectedData?.elementId) {
            let stylesToAdd: string[] = [];

            if (newValue !== 'Select') {
                stylesToAdd = [bpPrefix ? `${bpPrefix}${newValue}` : newValue];
            }

            // Build specific class patterns to remove based on current state/breakpoint
            const classes = getTailwindClasses(selectedData.elementId);
            const classesToRemove: string[] = [];

            classes.forEach(cls => {
                // Check if this class has hover prefix
                const classHasHover = hasHoverPrefix(cls);
                // Get the breakpoint prefix this class has
                const classPrefix = getClassBreakpointPrefix(cls);

                // Determine if this class matches the current state (hover or not)
                const isCurrentState = stateType === 'hover' ? classHasHover : !classHasHover;

                // Check if breakpoint prefix matches current breakpoint/state
                const expectedPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
                const isPrefixMatch = classPrefix === expectedPrefix;

                // Strip ALL prefixes to check if it's a position class
                const classWithoutPrefixes = cls
                    .replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '') // Remove breakpoint
                    .replace(/^hover:/, ''); // Remove hover

                const isPositionClass = POSITION_CLASSES.includes(classWithoutPrefixes);

                if (isCurrentState && isPrefixMatch && isPositionClass) {
                    classesToRemove.push(cls);
                }
            });

            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd,
                simpleClassesToRemove: classesToRemove.length > 0 ? classesToRemove : POSITION_CLASSES
            });
        }
    };

    // Apply grid changes
    const applyGridChanges = (cols?: string, span?: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        const columnsValue = cols !== undefined ? cols : gridColumns;
        const spanValue = span !== undefined ? span : gridSpan;

        // Handle grid columns
        if (columnsValue) {
            stylesToAdd.push(`${bpPrefix}grid-cols-${columnsValue}`);
        }
        // Always remove all old grid-cols classes
        simpleClassesToRemove.push(...GRID_COLS_CLASSES);

        // Handle col-span - remove all old col-span classes first, then add new one
        simpleClassesToRemove.push(...COL_SPAN_CLASSES);
        if (spanValue) {
            stylesToAdd.push(`${bpPrefix}col-span-${spanValue}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove
        });
    };

    // Apply flex changes
    const applyFlexChanges = (wrap?: string, direction?: string, justify?: string, align?: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Use provided values or state values
        const wrapValue = wrap !== undefined ? wrap : flexWrap;
        const dirValue = direction !== undefined ? direction : flexDirection;
        const justifyValue = justify !== undefined ? justify : justifyContent;
        const alignValue = align !== undefined ? align : alignItems;

        // Add/remove flex wrap classes
        const flexWrapMap: { [key: string]: string } = {
            nowrap: 'flex-nowrap',
            wrap: 'flex-wrap',
            'wrap-reverse': 'flex-wrap-reverse'
        };

        stylesToAdd.push(`${bpPrefix}${flexWrapMap[wrapValue]}`);
        simpleClassesToRemove.push('flex-nowrap', 'flex-wrap', 'flex-wrap-reverse');

        // Add/remove flex direction classes
        const flexDirMap: { [key: string]: string } = {
            row: 'flex-row',
            col: 'flex-col',
            'row-reverse': 'flex-row-reverse',
            'col-reverse': 'flex-col-reverse'
        };

        stylesToAdd.push(`${bpPrefix}${flexDirMap[dirValue]}`);
        simpleClassesToRemove.push('flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse');

        // Add justify-content class
        stylesToAdd.push(`${bpPrefix}${justifyValue}`);
        simpleClassesToRemove.push(...JUSTIFY_CONTENT_CLASSES);

        // Add align-items class
        stylesToAdd.push(`${bpPrefix}${alignValue}`);
        simpleClassesToRemove.push(...ALIGN_ITEMS_CLASSES);

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove
        });
    };

    // Apply position offset changes
    const applyPositionOffsets = (topVal?: string, bottomVal?: string, leftVal?: string, rightVal?: string, unit?: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const stylesToAdd: string[] = [];
        const prefixesToRemove: string[] = [];

        const currentUnit = unit !== undefined ? unit : posUnit;
        const topValue = topVal !== undefined ? topVal : top;
        const bottomValue = bottomVal !== undefined ? bottomVal : bottom;
        const leftValue = leftVal !== undefined ? leftVal : left;
        const rightValue = rightVal !== undefined ? rightVal : right;

        if (topValue) {
            stylesToAdd.push(`${bpPrefix}top-[${topValue}${currentUnit}]`);
            prefixesToRemove.push('top');
        } else {
            prefixesToRemove.push('top');
        }

        if (bottomValue) {
            stylesToAdd.push(`${bpPrefix}bottom-[${bottomValue}${currentUnit}]`);
            prefixesToRemove.push('bottom');
        } else {
            prefixesToRemove.push('bottom');
        }

        if (leftValue) {
            stylesToAdd.push(`${bpPrefix}left-[${leftValue}${currentUnit}]`);
            prefixesToRemove.push('left');
        } else {
            prefixesToRemove.push('left');
        }

        if (rightValue) {
            stylesToAdd.push(`${bpPrefix}right-[${rightValue}${currentUnit}]`);
            prefixesToRemove.push('right');
        } else {
            prefixesToRemove.push('right');
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove
        });
    };



    const handlePosUnitChange = (newUnit: string) => {
        setPosUnit(newUnit);
        // Reapply offsets with new unit
        if (selectedData?.elementId) {
            applyPositionOffsets(top, bottom, left, right, newUnit);
        }
    };

    // Handle justify content change
    const handleJustifyContentChange = (justifyClass: string) => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        setJustifyContent(justifyClass);
        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [bpPrefix ? `${bpPrefix}${justifyClass}` : justifyClass],
                simpleClassesToRemove: JUSTIFY_CONTENT_CLASSES
            });
        }
    };

    // Handle align items change
    const handleAlignItemsChange = (alignClass: string) => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        setAlignItems(alignClass);
        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [bpPrefix ? `${bpPrefix}${alignClass}` : alignClass],
                simpleClassesToRemove: ALIGN_ITEMS_CLASSES
            });
        }
    };

    // Handle icon click for alignment combinations
    const handleAlignmentIconClick = (justify: string, align: string) => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        setJustifyContent(justify);
        setAlignItems(align);
        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [
                    bpPrefix ? `${bpPrefix}${justify}` : justify,
                    bpPrefix ? `${bpPrefix}${align}` : align
                ],
                simpleClassesToRemove: [...JUSTIFY_CONTENT_CLASSES, ...ALIGN_ITEMS_CLASSES]
            });
        }
    };

    return (
        <div>
            {/* Display Section */}
            <div className="px-2 flex gap-20 items-center justify-between">
                <p className="text-gray-400 mb-1 py-2">Display</p>
                <select
                    value={displayValue}
                    onChange={handleDisplayChange}
                    className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full"
                >
                    <option className="bg-black/80" value="Select">Select</option>
                    <option className="bg-black/80" value="block">Block</option>
                    <option className="bg-black/80" value="inline">Inline</option>
                    <option className="bg-black/80" value="inline-block">Inline-block</option>
                    <option className="bg-black/80" value="flex">Flex</option>
                    <option className="bg-black/80" value="grid">Grid</option>
                    <option className="bg-black/80" value="none">None</option>
                </select>
            </div>

            {/* Position Section - Always visible */}
            <div className="px-2 flex gap-20 items-center justify-between">
                <p className="text-gray-400 mb-1 py-2">Position</p>
                <select
                    value={positionValue}
                    onChange={handlePositionChange}
                    className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full"
                >
                    <option className="bg-black/80" value="Select">Select</option>
                    <option className="bg-black/80" value="static">Static</option>
                    <option className="bg-black/80" value="fixed">Fixed</option>
                    <option className="bg-black/80" value="absolute">Absolute</option>
                    <option className="bg-black/80" value="relative">Relative</option>
                    <option className="bg-black/80" value="sticky">Sticky</option>
                </select>
            </div>

            {/* Grid Section - Only visible when grid display is selected */}
            {displayValue === 'grid' && selectedData?.elementId && (
                <div className="px-2 pb-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <p className="text-xs">Grid Columns</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={gridColumns}
                                    onChange={(e) => {
                                        setGridColumns(e.target.value);
                                        applyGridChanges(e.target.value, gridSpan);
                                    }}
                                    className="outline-none w-[68px]"
                                    type="number"
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs">Grid Span</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={gridSpan}
                                    onChange={(e) => {
                                        setGridSpan(e.target.value);
                                        applyGridChanges(gridColumns, e.target.value);
                                    }}
                                    className="outline-none w-[68px]"
                                    type="number"
                                    placeholder="0"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Grid Span Section - Visible when element selected but NOT in grid display mode */}
            {displayValue !== 'grid' && selectedData?.elementId && (
                <div className="px-2 pb-2">
                    <div className="space-y-2">
                        <p className="text-xs">Grid Span</p>
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                value={gridSpan}
                                onChange={(e) => {
                                    setGridSpan(e.target.value);
                                    applyGridChanges(gridColumns, e.target.value);
                                }}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Flex Section - Only visible when flex display is selected */}
            {displayValue === 'flex' && (
                <div className="px-2 pb-2 space-y-2">
                    <div className="space-y-2">
                        <p className="text-xs font-semibold">Alignment</p>

                        <div className="flex justify-between gap-2">
                            <div className="grid grid-cols-3 gap-5 space-y-0 border p-2 rounded border-white/15">
                                {/* Row 1: items-start combinations */}
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-start', 'items-start')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-start' && alignItems === 'items-start' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Start, Start"
                                >
                                    <MdOutlineAlignHorizontalLeft />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-center', 'items-start')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-center' && alignItems === 'items-start' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Center, Start"
                                >
                                    <MdAlignHorizontalCenter />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-end', 'items-start')}
                                    className={`text-center transition-colors ${justifyContent === 'justify-end' && alignItems === 'items-start' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="End, Start"
                                >
                                    <MdOutlineAlignHorizontalRight />
                                </button>

                                {/* Row 2: items-center combinations */}
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-start', 'items-center')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-start' && alignItems === 'items-center' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Start, Center"
                                >
                                    <MdOutlineAlignHorizontalLeft />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-center', 'items-center')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-center' && alignItems === 'items-center' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Center, Center"
                                >
                                    <MdAlignHorizontalCenter />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-end', 'items-center')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-end' && alignItems === 'items-center' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="End, Center"
                                >
                                    <MdOutlineAlignHorizontalRight />
                                </button>

                                {/* Row 3: items-end combinations */}
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-start', 'items-end')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-start' && alignItems === 'items-end' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Start, End"
                                >
                                    <MdOutlineAlignHorizontalLeft />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-center', 'items-end')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-center' && alignItems === 'items-end' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="Center, End"
                                >
                                    <MdAlignHorizontalCenter />
                                </button>
                                <button
                                    onClick={() => handleAlignmentIconClick('justify-end', 'items-end')}
                                    className={`text-center text-[14px] transition-colors ${justifyContent === 'justify-end' && alignItems === 'items-end' ? 'text-purple-400' : 'text-white/60 hover:text-purple-400'}`}
                                    title="End, End"
                                >
                                    <MdOutlineAlignHorizontalRight />
                                </button>
                            </div>

                            <div className="space-y-2 w-full max-w-[100px]">
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold">Vertical</p>
                                    <select
                                        value={alignItems}
                                        onChange={(e) => handleAlignItemsChange(e.target.value)}
                                        className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full text-sm"
                                    >
                                        <option className="bg-black/80" value="items-start">Start</option>
                                        <option className="bg-black/80" value="items-center">Center</option>
                                        <option className="bg-black/80" value="items-end">End</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <p className="text-xs font-semibold">Horizontal</p>
                                    <select
                                        value={justifyContent}
                                        onChange={(e) => handleJustifyContentChange(e.target.value)}
                                        className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full text-sm"
                                    >
                                        <option className="bg-black/80" value="justify-start">Start</option>
                                        <option className="bg-black/80" value="justify-center">Center</option>
                                        <option className="bg-black/80" value="justify-end">End</option>
                                        <option className="bg-black/80" value="justify-between">Between</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs font-semibold">Flex Wrap</p>
                        <select
                            value={flexWrap}
                            onChange={(e) => {
                                setFlexWrap(e.target.value);
                                applyFlexChanges(e.target.value, flexDirection, justifyContent, alignItems);
                            }}
                            className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full"
                        >
                            <option className="bg-black/80" value="nowrap">No Wrap</option>
                            <option className="bg-black/80" value="wrap">Wrap</option>
                            <option className="bg-black/80" value="wrap-reverse">Wrap Reverse</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Position Offsets - Always visible when element is selected */}
            {selectedData?.elementId && (
                <div className="px-2 pb-2">
                    <p className="text-xs font-semibold text-gray-400 mb-2">Position Offsets</p>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <p className="text-xs">Top</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={top}
                                    onChange={(e) => {
                                        setTop(e.target.value);
                                        applyPositionOffsets(e.target.value, bottom, left, right, posUnit);
                                    }}
                                    className="outline-none w-[68px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                />
                                <select
                                    onChange={(e) => handlePosUnitChange(e.target.value)}
                                    className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={posUnit}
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
                            <p className="text-xs">Bottom</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={bottom}
                                    onChange={(e) => {
                                        setBottom(e.target.value);
                                        applyPositionOffsets(top, e.target.value, left, right, posUnit);
                                    }}
                                    className="outline-none w-[68px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                />
                                <select
                                    onChange={(e) => handlePosUnitChange(e.target.value)}
                                    className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={posUnit}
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
                            <p className="text-xs">Left</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={left}
                                    onChange={(e) => {
                                        setLeft(e.target.value);
                                        applyPositionOffsets(top, bottom, e.target.value, right, posUnit);
                                    }}
                                    className="outline-none w-[68px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                />
                                <select
                                    onChange={(e) => handlePosUnitChange(e.target.value)}
                                    className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={posUnit}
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
                            <p className="text-xs">Right</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={right}
                                    onChange={(e) => {
                                        setRight(e.target.value);
                                        applyPositionOffsets(top, bottom, left, e.target.value, posUnit);
                                    }}
                                    className="outline-none w-[68px] bg-transparent text-white"
                                    type="number"
                                    placeholder="0"
                                />
                                <select
                                    onChange={(e) => handlePosUnitChange(e.target.value)}
                                    className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                                    value={posUnit}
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
                </div>
            )}
        </div>
    );
}