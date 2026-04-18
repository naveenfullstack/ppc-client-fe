import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { MdOutlineAlignHorizontalLeft, MdOutlineAlignHorizontalRight, MdOutlineAlignVerticalTop, MdAlignVerticalBottom, MdAlignHorizontalCenter } from "react-icons/md";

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

const DISPLAY_CLASSES = ['block', 'inline', 'inline-block', 'flex', 'grid', 'hidden'];
const POSITION_CLASSES = ['static', 'fixed', 'absolute', 'relative', 'sticky'];
const FLEX_RELATED_CLASSES = ['flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse', 'flex-wrap', 'flex-wrap-reverse', 'flex-nowrap', 'justify-start', 'justify-end', 'justify-center', 'justify-between', 'justify-around', 'justify-evenly', 'items-start', 'items-end', 'items-center', 'items-baseline', 'items-stretch'];

const JUSTIFY_CONTENT_CLASSES = ['justify-start', 'justify-center', 'justify-end', 'justify-between', 'justify-around', 'justify-evenly'];
const ALIGN_ITEMS_CLASSES = ['items-start', 'items-center', 'items-end', 'items-baseline', 'items-stretch'];

export default function Display({ units, selectedData, editorRef, activeBreakpoint }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any }) {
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
     * e.g., "max-[769px]:flex" -> "flex"
     */
    const stripBreakpointPrefix = (className: string): string => {
        return className.replace(/^((min-\[[0-9]+px\]|max-\[[0-9]+px\])(:(min|max)-\[[0-9]+px\])?:)?/, '');
    };

    // Populate UI with current values whenever element changes
    useEffect(() => {
        if (!selectedData?.elementId || !editorRef?.current) {
            setDisplayValue("block");
            setPositionValue("static");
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
        
        // Filter classes by current breakpoint
        const filteredClasses = filterByBreakpoint(classes, activeBreakpoint);
        
        // Strip breakpoint prefix from classes for matching
        const cleanedClasses = filteredClasses.map(stripBreakpointPrefix);

        // Find display class
        let foundDisplay = "block";
        for (const displayClass of DISPLAY_CLASSES) {
            if (cleanedClasses.includes(displayClass)) {
                foundDisplay = displayClass;
                break;
            }
        }
        setDisplayValue(foundDisplay);

        // Find position class
        let foundPosition = "static";
        for (const posClass of POSITION_CLASSES) {
            if (cleanedClasses.includes(posClass)) {
                foundPosition = posClass;
                break;
            }
        }
        setPositionValue(foundPosition);

        // Extract value from bracket classes
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$/);
            return match ? match[1] : "";
        };

        // Find grid-related classes
        const gridColsClass = cleanedClasses.find(c => c.startsWith("grid-cols-["));
        const gridSpanClass = cleanedClasses.find(c => c.startsWith("col-span-["));
        setGridColumns(gridColsClass ? extractValue(gridColsClass) : "");
        setGridSpan(gridSpanClass ? extractValue(gridSpanClass) : "");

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

        // Find justify-content class
        const foundJustify = cleanedClasses.find(c => JUSTIFY_CONTENT_CLASSES.includes(c));
        setJustifyContent(foundJustify || "justify-start");

        // Find align-items class
        const foundAlignItems = cleanedClasses.find(c => ALIGN_ITEMS_CLASSES.includes(c));
        setAlignItems(foundAlignItems || "items-stretch");

        // Find position offset classes
        const topClass = cleanedClasses.find(c => c.startsWith("top-["));
        const bottomClass = cleanedClasses.find(c => c.startsWith("bottom-["));
        const leftClass = cleanedClasses.find(c => c.startsWith("left-["));
        const rightClass = cleanedClasses.find(c => c.startsWith("right-["));

        setTop(topClass ? extractValue(topClass) : "");
        setBottom(bottomClass ? extractValue(bottomClass) : "");
        setLeft(leftClass ? extractValue(leftClass) : "");
        setRight(rightClass ? extractValue(rightClass) : "");
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint]);

    // Apply display change
    const handleDisplayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        setDisplayValue(newValue);

        if (selectedData?.elementId) {
            const displayClass = newValue === 'none' ? 'hidden' : newValue;
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [bpPrefix ? `${bpPrefix}${displayClass}` : displayClass],
                simpleClassesToRemove: DISPLAY_CLASSES,
                prefixesToRemove: newValue !== 'flex' ? ['justify', 'items', 'flex'] : undefined
            });
        }
    };

    // Apply position change
    const handlePositionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        setPositionValue(newValue);

        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [bpPrefix ? `${bpPrefix}${newValue}` : newValue],
                simpleClassesToRemove: POSITION_CLASSES
            });
        }
    };

    // Apply grid changes
    const applyGridChanges = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        const stylesToAdd: string[] = [];
        const prefixesToRemove: string[] = [];

        if (gridColumns) {
            stylesToAdd.push(`${bpPrefix}grid-cols-[${gridColumns}]`);
            prefixesToRemove.push('grid-cols');
        }

        if (gridSpan) {
            stylesToAdd.push(`${bpPrefix}col-span-[${gridSpan}]`);
            prefixesToRemove.push('col-span');
        }

        if (stylesToAdd.length === 0) return;

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove
        });
    };

    // Apply flex changes
    const applyFlexChanges = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Add/remove flex wrap classes
        const flexWrapMap: { [key: string]: string } = {
            nowrap: 'flex-nowrap',
            wrap: 'flex-wrap',
            'wrap-reverse': 'flex-wrap-reverse'
        };

        stylesToAdd.push(`${bpPrefix}${flexWrapMap[flexWrap]}`);
        simpleClassesToRemove.push('flex-nowrap', 'flex-wrap', 'flex-wrap-reverse');

        // Add/remove flex direction classes
        const flexDirMap: { [key: string]: string } = {
            row: 'flex-row',
            col: 'flex-col',
            'row-reverse': 'flex-row-reverse',
            'col-reverse': 'flex-col-reverse'
        };

        stylesToAdd.push(`${bpPrefix}${flexDirMap[flexDirection]}`);
        simpleClassesToRemove.push('flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse');

        // Add justify-content class
        stylesToAdd.push(`${bpPrefix}${justifyContent}`);
        simpleClassesToRemove.push(...JUSTIFY_CONTENT_CLASSES);

        // Add align-items class
        stylesToAdd.push(`${bpPrefix}${alignItems}`);
        simpleClassesToRemove.push(...ALIGN_ITEMS_CLASSES);

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove
        });
    };

    // Apply position offset changes
    const applyPositionOffsets = () => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
        const stylesToAdd: string[] = [];
        const prefixesToRemove: string[] = [];

        if (top) {
            stylesToAdd.push(`${bpPrefix}top-[${top}${posUnit}]`);
            prefixesToRemove.push('top');
        }

        if (bottom) {
            stylesToAdd.push(`${bpPrefix}bottom-[${bottom}${posUnit}]`);
            prefixesToRemove.push('bottom');
        }

        if (left) {
            stylesToAdd.push(`${bpPrefix}left-[${left}${posUnit}]`);
            prefixesToRemove.push('left');
        }

        if (right) {
            stylesToAdd.push(`${bpPrefix}right-[${right}${posUnit}]`);
            prefixesToRemove.push('right');
        }

        if (stylesToAdd.length === 0) return;

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove
        });
    };

    const handleGridInputBlur = () => {
        applyGridChanges();
    };

    const handleFlexChange = () => {
        applyFlexChanges();
    };

    const handlePositionOffsetBlur = () => {
        applyPositionOffsets();
    };

    const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>, callback: () => void) => {
        if (e.key === "Enter") {
            callback();
        }
    };

    const handlePosUnitChange = (newUnit: string) => {
        setPosUnit(newUnit);
        // Reapply offsets with new unit
        if (selectedData?.elementId && (top || bottom || left || right)) {
            setTimeout(() => applyPositionOffsets(), 0);
        }
    };

    // Handle justify content change
    const handleJustifyContentChange = (justifyClass: string) => {
        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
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
        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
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
        const bpPrefix = getBreakpointPrefix(activeBreakpoint);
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
                    <option className="bg-black/80" value="static">Static</option>
                    <option className="bg-black/80" value="fixed">Fixed</option>
                    <option className="bg-black/80" value="absolute">Absolute</option>
                    <option className="bg-black/80" value="relative">Relative</option>
                    <option className="bg-black/80" value="sticky">Sticky</option>
                </select>
            </div>

            {/* Grid Section - Only visible when grid display is selected */}
            {displayValue === 'grid' && (
                <div className="px-2 pb-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <p className="text-xs">Grid Columns</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={gridColumns}
                                    onChange={(e) => setGridColumns(e.target.value)}
                                    onBlur={handleGridInputBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyGridChanges)}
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
                                    onChange={(e) => setGridSpan(e.target.value)}
                                    onBlur={handleGridInputBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyGridChanges)}
                                    className="outline-none w-[68px]"
                                    type="number"
                                    placeholder="0"
                                />
                            </div>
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
                                        value={justifyContent}
                                        onChange={(e) => handleJustifyContentChange(e.target.value)}
                                        className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full text-sm"
                                    >
                                        <option className="bg-black/80" value="justify-start">Start</option>
                                        <option className="bg-black/80" value="justify-center">Center</option>
                                        <option className="bg-black/80" value="justify-end">End</option>
                                        <option className="bg-black/80" value="justify-between">Between</option>
                                        <option className="bg-black/80" value="justify-around">Around</option>
                                        <option className="bg-black/80" value="justify-evenly">Evenly</option>
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <p className="text-xs font-semibold">Horizontal</p>
                                    <select
                                        value={alignItems}
                                        onChange={(e) => handleAlignItemsChange(e.target.value)}
                                        className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full text-sm"
                                    >
                                        <option className="bg-black/80" value="items-start">Start</option>
                                        <option className="bg-black/80" value="items-center">Center</option>
                                        <option className="bg-black/80" value="items-end">End</option>
                                        <option className="bg-black/80" value="items-baseline">Baseline</option>
                                        <option className="bg-black/80" value="items-stretch">Stretch</option>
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
                                setTimeout(() => applyFlexChanges(), 0);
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

            {/* Position Offsets - Only visible when absolute, fixed, or sticky is selected */}
            {(positionValue === 'absolute' || positionValue === 'fixed' || positionValue === 'sticky') && (
                <div className="px-2 pb-2">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <p className="text-xs">Top</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    value={top}
                                    onChange={(e) => setTop(e.target.value)}
                                    onBlur={handlePositionOffsetBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyPositionOffsets)}
                                    className="outline-none w-[68px]"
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
                                    onChange={(e) => setBottom(e.target.value)}
                                    onBlur={handlePositionOffsetBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyPositionOffsets)}
                                    className="outline-none w-[68px]"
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
                                    onChange={(e) => setLeft(e.target.value)}
                                    onBlur={handlePositionOffsetBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyPositionOffsets)}
                                    className="outline-none w-[68px]"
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
                                    onChange={(e) => setRight(e.target.value)}
                                    onBlur={handlePositionOffsetBlur}
                                    onKeyDown={(e) => handleInputKeyDown(e, applyPositionOffsets)}
                                    className="outline-none w-[68px]"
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