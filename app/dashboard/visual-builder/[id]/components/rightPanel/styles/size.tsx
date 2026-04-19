'use client';

import { useState, useEffect } from 'react';
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { generateBreakpointPrefix } from '../../BreakpointManager';

export default function Size({ selectedData, editorRef, activeBreakpoint, stateType, units }: { selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string, units: string[] }) {
    const { updateStyles } = useTailwindClasses(editorRef);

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
    const breakpointPrefix = generateBreakpointPrefix(activeBreakpoint);

    // Get hover prefix based on stateType
    const hoverPrefix = stateType === 'hover' ? 'hover:' : '';
    const fullPrefix = `${breakpointPrefix}${hoverPrefix}`;

    // Reset and reload values when stateType changes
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
    }, [stateType]);

    // Load current styles from selected element
    useEffect(() => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];
        const classString = classes.join(' ');

        // Extract values from existing Tailwind classes
        const extractValue = (pattern: RegExp, classes: string[]): { value: string, unit: string } => {
            for (const cls of classes) {
                // When loading hover state, look for hover: prefix
                if (stateType === 'hover' && !cls.includes('hover:')) continue;
                // When loading normal state, skip hover prefixed classes
                if (stateType === 'state' && cls.includes('hover:')) continue;

                const match = cls.match(pattern);
                if (match) {
                    // Handle breakpoint prefixes
                    const fullClass = match[1];
                    const brackets = fullClass.match(/\[(.+)\]/);
                    if (brackets) {
                        const value = brackets[1];
                        const unitMatch = value.match(/^([\d.]+)([a-z%]+)$/);
                        if (unitMatch) {
                            return { value: unitMatch[1], unit: unitMatch[2] };
                        }
                    }
                }
            }
            return { value: '', unit: 'px' };
        };

        // Load all current values
        setWidth(extractValue(/w-\[(.+)\]/, classes));
        setHeight(extractValue(/h-\[(.+)\]/, classes));
        setMinWidth(extractValue(/min-w-\[(.+)\]/, classes));
        setMinHeight(extractValue(/min-h-\[(.+)\]/, classes));
        setMaxWidth(extractValue(/max-w-\[(.+)\]/, classes));
        setMaxHeight(extractValue(/max-h-\[(.+)\]/, classes));

        // Load overflow values
        const overflowClass = classes.find((cls: string) => {
            if (stateType === 'hover' && !cls.includes('hover:')) return false;
            if (stateType === 'state' && cls.includes('hover:')) return false;
            return cls.includes('overflow-') && !cls.includes('-y') && !cls.includes('-x');
        });
        if (overflowClass) {
            const match = overflowClass.match(/overflow-(hidden|auto|visible|scroll)/);
            if (match) setOverflow(match[1]);
        }

        const overflowYClass = classes.find((cls: string) => {
            if (stateType === 'hover' && !cls.includes('hover:')) return false;
            if (stateType === 'state' && cls.includes('hover:')) return false;
            return cls.includes('overflow-y-');
        });
        if (overflowYClass) {
            const match = overflowYClass.match(/overflow-y-(hidden|auto|visible|scroll)/);
            if (match) setOverflowY(match[1]);
        }

        const overflowXClass = classes.find((cls: string) => {
            if (stateType === 'hover' && !cls.includes('hover:')) return false;
            if (stateType === 'state' && cls.includes('hover:')) return false;
            return cls.includes('overflow-x-');
        });
        if (overflowXClass) {
            const match = overflowXClass.match(/overflow-x-(hidden|auto|visible|scroll)/);
            if (match) setOverflowX(match[1]);
        }
    }, [selectedData?.elementId, editorRef, stateType]);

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
        <div className="space-y-2 px-2 pt-2">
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