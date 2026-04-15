import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';

const DISPLAY_CLASSES = ['block', 'inline', 'inline-block', 'flex', 'grid', 'hidden'];
const POSITION_CLASSES = ['static', 'fixed', 'absolute', 'relative', 'sticky'];

export default function Display({ units, selectedData, editorRef }: { units: string[], selectedData: any, editorRef: any }) {
    const [displayValue, setDisplayValue] = useState("block");
    const [positionValue, setPositionValue] = useState("static");
    const [gridType, setGridType] = useState("column");
    const [gridColumns, setGridColumns] = useState("");
    const [gridSpan, setGridSpan] = useState("");
    const [flexWrap, setFlexWrap] = useState("nowrap");
    const [flexDirection, setFlexDirection] = useState("row");
    const [top, setTop] = useState("");
    const [bottom, setBottom] = useState("");
    const [left, setLeft] = useState("");
    const [right, setRight] = useState("");
    const [posUnit, setPosUnit] = useState("px");

    // Use Tailwind classes hook
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);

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
            setTop("");
            setBottom("");
            setLeft("");
            setRight("");
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);

        // Find display class
        let foundDisplay = "block";
        for (const displayClass of DISPLAY_CLASSES) {
            if (classes.includes(displayClass)) {
                foundDisplay = displayClass;
                break;
            }
        }
        setDisplayValue(foundDisplay);

        // Find position class
        let foundPosition = "static";
        for (const posClass of POSITION_CLASSES) {
            if (classes.includes(posClass)) {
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
        const gridColsClass = classes.find(c => c.startsWith("grid-cols-["));
        const gridSpanClass = classes.find(c => c.startsWith("col-span-["));
        setGridColumns(gridColsClass ? extractValue(gridColsClass) : "");
        setGridSpan(gridSpanClass ? extractValue(gridSpanClass) : "");

        // Find flex-related classes
        const flexWrapClass = classes.find(c => c.startsWith("flex-wrap") || c.startsWith("flex-nowrap") || c.startsWith("flex-wrap-reverse"));
        const flexDirClass = classes.find(c => c.startsWith("flex-row") || c.startsWith("flex-col") || c.startsWith("flex-row-reverse") || c.startsWith("flex-col-reverse"));

        if (flexWrapClass?.includes("wrap")) setFlexWrap("wrap");
        else if (flexWrapClass?.includes("wrap-reverse")) setFlexWrap("wrap-reverse");
        else setFlexWrap("nowrap");

        if (flexDirClass?.includes("flex-col")) setFlexDirection("col");
        else if (flexDirClass?.includes("flex-row-reverse")) setFlexDirection("row-reverse");
        else if (flexDirClass?.includes("flex-col-reverse")) setFlexDirection("col-reverse");
        else setFlexDirection("row");

        // Find position offset classes
        const topClass = classes.find(c => c.startsWith("top-["));
        const bottomClass = classes.find(c => c.startsWith("bottom-["));
        const leftClass = classes.find(c => c.startsWith("left-["));
        const rightClass = classes.find(c => c.startsWith("right-["));

        setTop(topClass ? extractValue(topClass) : "");
        setBottom(bottomClass ? extractValue(bottomClass) : "");
        setLeft(leftClass ? extractValue(leftClass) : "");
        setRight(rightClass ? extractValue(rightClass) : "");
    }, [selectedData?.elementId, getTailwindClasses]);

    // Apply display change
    const handleDisplayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        setDisplayValue(newValue);

        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [newValue === 'none' ? 'hidden' : newValue],
                simpleClassesToRemove: DISPLAY_CLASSES
            });
        }
    };

    // Apply position change
    const handlePositionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        setPositionValue(newValue);

        if (selectedData?.elementId) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [newValue],
                simpleClassesToRemove: POSITION_CLASSES
            });
        }
    };

    // Apply grid changes
    const applyGridChanges = () => {
        if (!selectedData?.elementId) return;

        const stylesToAdd: string[] = [];
        const prefixesToRemove: string[] = [];

        if (gridColumns) {
            stylesToAdd.push(`grid-cols-[${gridColumns}]`);
            prefixesToRemove.push('grid-cols');
        }

        if (gridSpan) {
            stylesToAdd.push(`col-span-[${gridSpan}]`);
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

        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Add/remove flex wrap classes
        const flexWrapMap: { [key: string]: string } = {
            nowrap: 'flex-nowrap',
            wrap: 'flex-wrap',
            'wrap-reverse': 'flex-wrap-reverse'
        };

        stylesToAdd.push(flexWrapMap[flexWrap]);
        simpleClassesToRemove.push('flex-nowrap', 'flex-wrap', 'flex-wrap-reverse');

        // Add/remove flex direction classes
        const flexDirMap: { [key: string]: string } = {
            row: 'flex-row',
            col: 'flex-col',
            'row-reverse': 'flex-row-reverse',
            'col-reverse': 'flex-col-reverse'
        };

        stylesToAdd.push(flexDirMap[flexDirection]);
        simpleClassesToRemove.push('flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse');

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove
        });
    };

    // Apply position offset changes
    const applyPositionOffsets = () => {
        if (!selectedData?.elementId) return;

        const stylesToAdd: string[] = [];
        const prefixesToRemove: string[] = [];

        if (top) {
            stylesToAdd.push(`top-[${top}${posUnit}]`);
            prefixesToRemove.push('top');
        }

        if (bottom) {
            stylesToAdd.push(`bottom-[${bottom}${posUnit}]`);
            prefixesToRemove.push('bottom');
        }

        if (left) {
            stylesToAdd.push(`left-[${left}${posUnit}]`);
            prefixesToRemove.push('left');
        }

        if (right) {
            stylesToAdd.push(`right-[${right}${posUnit}]`);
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
                        <p className="text-xs font-semibold">Flex Direction</p>
                        <select
                            value={flexDirection}
                            onChange={(e) => {
                                setFlexDirection(e.target.value);
                                setTimeout(() => applyFlexChanges(), 0);
                            }}
                            className="outline-none px-2 text-white/60 border border-white/15 rounded text-white placeholder:text-gray-500 p-0.5 w-full"
                        >
                            <option className="bg-black/80" value="row">Row</option>
                            <option className="bg-black/80" value="col">Column</option>
                            <option className="bg-black/80" value="row-reverse">Row Reverse</option>
                            <option className="bg-black/80" value="col-reverse">Column Reverse</option>
                        </select>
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