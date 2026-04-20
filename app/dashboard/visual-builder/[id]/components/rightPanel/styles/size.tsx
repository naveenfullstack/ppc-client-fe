'use client';

import { useState, useEffect } from 'react';
import { useTailwindClasses } from '../../../hook/useTailwindClasses';

// Helper function to generate breakpoint prefix (matching other style components)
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

export default function Size({ selectedData, editorRef, activeBreakpoint, stateType, units }: { selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string, units: string[] }) {
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);

    // State for all size properties
    const [width, setWidth] = useState({ value: '', unit: 'px' });
    const [height, setHeight] = useState({ value: '', unit: 'px' });
    const [minWidth, setMinWidth] = useState({ value: '', unit: 'px' });
    const [minHeight, setMinHeight] = useState({ value: '', unit: 'px' });
    const [maxWidth, setMaxWidth] = useState({ value: '', unit: 'px' });
    const [maxHeight, setMaxHeight] = useState({ value: '', unit: 'px' });
    const [overflow, setOverflow] = useState('Select');
    const [overflowY, setOverflowY] = useState('Select');
    const [overflowX, setOverflowX] = useState('Select');

    // Get breakpoint prefix for Tailwind classes
    const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType);

    // Full prefix includes both breakpoint and hover state
    const fullPrefix = bpPrefix;

    // Filter classes by breakpoint and state prefix
    const filterByBreakpoint = (classesToFilter: string[]): string[] => {
        if (bpPrefix) {
            return classesToFilter.filter(c => c.startsWith(bpPrefix));
        } else {
            // Only exclude classes with breakpoint prefixes (min-[Xpx], max-[Xpx]) and hover: prefix
            // Don't exclude min-w-, max-w-, min-h-, max-h- which are dimension classes
            return classesToFilter.filter(c => !c.match(/^(min-\[|max-\[|hover:)/));
        }
    };

    // Strip breakpoint prefix from class name for parsing
    const stripBreakpointPrefix = (className: string): string => {
        if (bpPrefix && className.startsWith(bpPrefix)) {
            return className.substring(bpPrefix.length);
        }
        return className;
    };

    // Reset and reload values when stateType or activeBreakpoint changes
    useEffect(() => {
        setWidth({ value: '', unit: 'px' });
        setHeight({ value: '', unit: 'px' });
        setMinWidth({ value: '', unit: 'px' });
        setMinHeight({ value: '', unit: 'px' });
        setMaxWidth({ value: '', unit: 'px' });
        setMaxHeight({ value: '', unit: 'px' });
        setOverflow('Select');
        setOverflowY('Select');
        setOverflowX('Select');
    }, [stateType, activeBreakpoint]);

    // Load current styles from selected element
    useEffect(() => {
        if (!selectedData?.elementId) {
            setWidth({ value: '', unit: 'px' });
            setHeight({ value: '', unit: 'px' });
            setMinWidth({ value: '', unit: 'px' });
            setMinHeight({ value: '', unit: 'px' });
            setMaxWidth({ value: '', unit: 'px' });
            setMaxHeight({ value: '', unit: 'px' });
            setOverflow('Select');
            setOverflowY('Select');
            setOverflowX('Select');
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Extract value and unit from class like "w-[300px]" -> { value: "300", unit: "px" }
        const extractValue = (className: string): { value: string, unit: string } => {
            const match = className.match(/\[(.+?)\]$/);
            if (match) {
                const value = match[1];
                const unitMatch = value.match(/^([\d.]+)([a-z%]+)$/);
                if (unitMatch) {
                    return { value: unitMatch[1], unit: unitMatch[2] };
                }
            }
            return { value: '', unit: 'px' };
        };

        // Find and extract dimension values
        const wClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("w-["));
        const hClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("h-["));
        const minWClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("min-w-["));
        const minHClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("min-h-["));
        const maxWClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("max-w-["));
        const maxHClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("max-h-["));

        // Set dimension values
        setWidth(wClass ? extractValue(stripBreakpointPrefix(wClass)) : { value: '', unit: 'px' });
        setHeight(hClass ? extractValue(stripBreakpointPrefix(hClass)) : { value: '', unit: 'px' });
        setMinWidth(minWClass ? extractValue(stripBreakpointPrefix(minWClass)) : { value: '', unit: 'px' });
        setMinHeight(minHClass ? extractValue(stripBreakpointPrefix(minHClass)) : { value: '', unit: 'px' });
        setMaxWidth(maxWClass ? extractValue(stripBreakpointPrefix(maxWClass)) : { value: '', unit: 'px' });
        setMaxHeight(maxHClass ? extractValue(stripBreakpointPrefix(maxHClass)) : { value: '', unit: 'px' });

        // Load overflow values
        const overflowClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.includes('overflow-') && !stripped.includes('-y') && !stripped.includes('-x');
        });
        if (overflowClass) {
            const stripped = stripBreakpointPrefix(overflowClass);
            const match = stripped.match(/overflow-(hidden|auto|visible|scroll)/);
            if (match) setOverflow(match[1]);
        }

        const overflowYClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.includes('overflow-y-');
        });
        if (overflowYClass) {
            const stripped = stripBreakpointPrefix(overflowYClass);
            const match = stripped.match(/overflow-y-(hidden|auto|visible|scroll)/);
            if (match) setOverflowY(match[1]);
        }

        const overflowXClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.includes('overflow-x-');
        });
        if (overflowXClass) {
            const stripped = stripBreakpointPrefix(overflowXClass);
            const match = stripped.match(/overflow-x-(hidden|auto|visible|scroll)/);
            if (match) setOverflowX(match[1]);
        }
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Handle dimension changes
    const handleDimensionChange = (property: string, value: string, unit: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let prefixesToRemove: string[] = [];
        let simpleClassesToRemove: string[] = [];

        if (value) {
            // If value exists (even "0"), add the style
            const className = `${fullPrefix}${property}-[${value}${unit}]`;
            stylesToAdd.push(className);
            prefixesToRemove.push(property);
        } else {
            // If value is empty, remove the style completely
            // For hover/breakpoint prefixed styles, use simpleClassesToRemove as a fallback
            prefixesToRemove.push(property);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: prefixesToRemove,
            simpleClassesToRemove,
        });
    };

    // Handle overflow changes
    const handleOverflowChange = (value: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let simpleClassesToRemove: string[] = [
            `${fullPrefix}overflow-hidden`,
            `${fullPrefix}overflow-auto`,
            `${fullPrefix}overflow-visible`,
            `${fullPrefix}overflow-scroll`
        ];

        if (value !== 'Select') {
            // If value is selected, add the style
            const className = `${fullPrefix}overflow-${value}`;
            stylesToAdd.push(className);
        }
        // If value is 'Select', simpleClassesToRemove will remove all overflow options

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove,
        });

        setOverflow(value);
    };

    // Handle overflow-y changes
    const handleOverflowYChange = (value: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let simpleClassesToRemove: string[] = [
            `${fullPrefix}overflow-y-hidden`,
            `${fullPrefix}overflow-y-auto`,
            `${fullPrefix}overflow-y-visible`,
            `${fullPrefix}overflow-y-scroll`
        ];

        if (value !== 'Select') {
            // If value is selected, add the style
            const className = `${fullPrefix}overflow-y-${value}`;
            stylesToAdd.push(className);
        }
        // If value is 'Select', simpleClassesToRemove will remove all overflow-y options

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove,
        });

        setOverflowY(value);
    };

    // Handle overflow-x changes
    const handleOverflowXChange = (value: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let simpleClassesToRemove: string[] = [
            `${fullPrefix}overflow-x-hidden`,
            `${fullPrefix}overflow-x-auto`,
            `${fullPrefix}overflow-x-visible`,
            `${fullPrefix}overflow-x-scroll`
        ];

        if (value !== 'Select') {
            // If value is selected, add the style
            const className = `${fullPrefix}overflow-x-${value}`;
            stylesToAdd.push(className);
        }
        // If value is 'Select', simpleClassesToRemove will remove all overflow-x options

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove,
        });

        setOverflowX(value);
    };

    return (
        <div className="space-y-2 p-2">
            <div className="grid grid-cols-2 gap-2">
                {/* Width */}
                <div className="space-y-2">
                    <p className="text-xs">Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={width.value}
                            onChange={(e) => {
                                setWidth({ ...width, value: e.target.value });
                                handleDimensionChange('w', e.target.value, width.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={width.unit}
                            onChange={(e) => {
                                setWidth({ ...width, unit: e.target.value });
                                handleDimensionChange('w', width.value, e.target.value);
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

                {/* Height */}
                <div className="space-y-2">
                    <p className="text-xs">Height</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={height.value}
                            onChange={(e) => {
                                setHeight({ ...height, value: e.target.value });
                                handleDimensionChange('h', e.target.value, height.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={height.unit}
                            onChange={(e) => {
                                setHeight({ ...height, unit: e.target.value });
                                handleDimensionChange('h', height.value, e.target.value);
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

                {/* Min Width */}
                <div className="space-y-2">
                    <p className="text-xs">Min Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={minWidth.value}
                            onChange={(e) => {
                                setMinWidth({ ...minWidth, value: e.target.value });
                                handleDimensionChange('min-w', e.target.value, minWidth.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={minWidth.unit}
                            onChange={(e) => {
                                setMinWidth({ ...minWidth, unit: e.target.value });
                                handleDimensionChange('min-w', minWidth.value, e.target.value);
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

                {/* Min Height */}
                <div className="space-y-2">
                    <p className="text-xs">Min Height</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={minHeight.value}
                            onChange={(e) => {
                                setMinHeight({ ...minHeight, value: e.target.value });
                                handleDimensionChange('min-h', e.target.value, minHeight.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={minHeight.unit}
                            onChange={(e) => {
                                setMinHeight({ ...minHeight, unit: e.target.value });
                                handleDimensionChange('min-h', minHeight.value, e.target.value);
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

                {/* Max Width */}
                <div className="space-y-2">
                    <p className="text-xs">Max Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={maxWidth.value}
                            onChange={(e) => {
                                setMaxWidth({ ...maxWidth, value: e.target.value });
                                handleDimensionChange('max-w', e.target.value, maxWidth.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={maxWidth.unit}
                            onChange={(e) => {
                                setMaxWidth({ ...maxWidth, unit: e.target.value });
                                handleDimensionChange('max-w', maxWidth.value, e.target.value);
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

                {/* Max Height */}
                <div className="space-y-2">
                    <p className="text-xs">Max Height</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            value={maxHeight.value}
                            onChange={(e) => {
                                setMaxHeight({ ...maxHeight, value: e.target.value });
                                handleDimensionChange('max-h', e.target.value, maxHeight.unit);
                            }}
                        />
                        <select
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                            value={maxHeight.unit}
                            onChange={(e) => {
                                setMaxHeight({ ...maxHeight, unit: e.target.value });
                                handleDimensionChange('max-h', maxHeight.value, e.target.value);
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

                {/* Overflow */}
                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                        value={overflow}
                        onChange={(e) => handleOverflowChange(e.target.value)}
                    >
                        <option className="bg-[#18181B] text-white">Select</option>
                        <option value="hidden" className="bg-[#18181B] text-white">Hidden</option>
                        <option value="auto" className="bg-[#18181B] text-white">Auto</option>
                        <option value="visible" className="bg-[#18181B] text-white">Visible</option>
                        <option value="scroll" className="bg-[#18181B] text-white">Scroll</option>
                    </select>
                </div>

                {/* Overflow Vertical (Y) */}
                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow Vertical</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                        value={overflowY}
                        onChange={(e) => handleOverflowYChange(e.target.value)}
                    >
                        <option className="bg-[#18181B] text-white">Select</option>
                        <option value="hidden" className="bg-[#18181B] text-white">Hidden</option>
                        <option value="auto" className="bg-[#18181B] text-white">Auto</option>
                        <option value="visible" className="bg-[#18181B] text-white">Visible</option>
                        <option value="scroll" className="bg-[#18181B] text-white">Scroll</option>
                    </select>
                </div>

                {/* Overflow Horizontal (X) */}
                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Overflow Horizontal</p>
                    <select
                        className={`w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                        value={overflowX}
                        onChange={(e) => handleOverflowXChange(e.target.value)}
                    >
                        <option className="bg-[#18181B] text-white">Select</option>
                        <option value="hidden" className="bg-[#18181B] text-white">Hidden</option>
                        <option value="auto" className="bg-[#18181B] text-white">Auto</option>
                        <option value="visible" className="bg-[#18181B] text-white">Visible</option>
                        <option value="scroll" className="bg-[#18181B] text-white">Scroll</option>
                    </select>
                </div>
            </div>
        </div>
    );
}