'use client';

import { useState, useEffect } from 'react';
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { useStates } from '../../../hook/useStates';
import { Chrome } from '@uiw/react-color';
import { IoMdClose } from "react-icons/io";

export default function Effects({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string }) {
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);
    const { getBreakpointPrefix, generateFilterRegex } = useStates();

    const [shadow, setShadow] = useState('');
    const [dropShadow, setDropShadow] = useState('');
    const [opacity, setOpacity] = useState('');
    const [blur, setBlur] = useState('');
    const [grayScale, setGrayScale] = useState('');
    const [appearance, setAppearance] = useState('');
    const [cursor, setCursor] = useState('');
    const [touchScroll, setTouchScroll] = useState('');
    const [userSelect, setUserSelect] = useState('');
    const [outlineType, setOutlineType] = useState('');
    const [outlineStyle, setOutlineStyle] = useState('');
    const [outlineWidth, setOutlineWidth] = useState('');
    const [outlineWidthUnit, setOutlineWidthUnit] = useState('px');
    const [objectPosition, setObjectPosition] = useState('');
    const [objectFit, setObjectFit] = useState('');

    // Color states
    const [accentColor, setAccentColor] = useState('');
    const [outlineColor, setOutlineColor] = useState('');
    const [activeColorMode, setActiveColorMode] = useState<'accent' | 'outline' | null>(null);

    // Get breakpoint prefix for Tailwind classes
    const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType);
    const fullPrefix = bpPrefix;

    // Filter classes by breakpoint and state prefix
    const filterByBreakpoint = (classesToFilter: string[]): string[] => {
        if (bpPrefix) {
            return classesToFilter.filter(c => c.startsWith(bpPrefix));
        } else {
            const filterRegex = generateFilterRegex(stateType);
            return classesToFilter.filter(c => !filterRegex.test(c));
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
        setShadow('');
        setDropShadow('');
        setOpacity('');
        setBlur('');
        setGrayScale('');
        setAppearance('');
        setCursor('');
        setTouchScroll('');
        setUserSelect('');
        setOutlineType('');
        setOutlineStyle('');
        setOutlineWidth('');
        setOutlineWidthUnit('px');
        setObjectPosition('');
        setObjectFit('');
        setAccentColor('');
        setOutlineColor('');
        setActiveColorMode(null);
    }, [stateType, activeBreakpoint]);

    // Load current styles from selected element
    useEffect(() => {
        if (!selectedData?.elementId) {
            setShadow('');
            setDropShadow('');
            setOpacity('');
            setBlur('');
            setGrayScale('');
            setAppearance('');
            setCursor('');
            setTouchScroll('');
            setUserSelect('');
            setOutlineType('');
            setOutlineStyle('');
            setOutlineWidth('');
            setOutlineWidthUnit('px');
            setObjectPosition('');
            setObjectFit('');
            setAccentColor('');
            setOutlineColor('');
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Extract numeric value from classes like "opacity-50", "grayscale-50"
        const extractNumericValue = (className: string): string => {
            const match = className.match(/-(\d+)$/);
            return match ? match[1] : '';
        };

        // Extract value and unit from bracket notation like "outline-[2px]"
        const extractBracketValue = (className: string): { value: string; unit: string } => {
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

        // Find and extract effect values
        const shadowClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("shadow-"));
        const dropShadowClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("drop-shadow-"));
        const opacityClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("opacity-"));
        const blurClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("blur-"));
        const grayScaleClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("grayscale-"));
        const appearanceClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("appearance-"));
        const cursorClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("cursor-"));
        const touchScrollClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("touch-"));
        const userSelectClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("select-"));

        // Find outline classes - can be outline, outline-none, or outline-[...]
        const outlineTypeClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped === 'outline' || stripped === 'outline-none';
        });

        // Find outline style classes (outline-solid, outline-dashed, etc.)
        const outlineStyleClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('outline-') && ['outline-solid', 'outline-dashed', 'outline-dotted', 'outline-double'].includes(stripped);
        });

        // Find outline width class (outline-[2px], etc. - not color)
        const outlineWidthClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('outline-[') && !stripped.includes('#');
        });

        // Find accent color class (accent-[#{HEX}])
        const accentColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('accent-[#');
        });

        // Find outline color class (outline-[#{HEX}]) - must contain # to distinguish from width
        const outlineColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('outline-[#');
        });

        // Find object-position classes (object-top-left, object-top, object-center, etc.)
        const objectPositionClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return [
                'object-top-left',
                'object-top',
                'object-top-right',
                'object-left',
                'object-center',
                'object-right',
                'object-bottom-left',
                'object-bottom',
                'object-bottom-right',
            ].includes(stripped);
        });

        // Find object-fit classes (object-contain, object-cover, object-fill, object-none)
        const objectFitClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return [
                'object-contain',
                'object-cover',
                'object-fill',
                'object-none',
            ].includes(stripped);
        });

        // Helper to extract hex color from bracket notation like "accent-[#ffffff]"
        const extractHexColor = (className: string): string => {
            const match = className.match(/\[(#[a-fA-F0-9]{3,8})\]$/);
            return match ? match[1] : '';
        };

        setShadow(shadowClass ? stripBreakpointPrefix(shadowClass) : '');
        setDropShadow(dropShadowClass ? stripBreakpointPrefix(dropShadowClass) : '');
        setOpacity(opacityClass ? extractNumericValue(stripBreakpointPrefix(opacityClass)) : '');
        setBlur(blurClass ? stripBreakpointPrefix(blurClass) : '');
        setGrayScale(grayScaleClass ? extractNumericValue(stripBreakpointPrefix(grayScaleClass)) : '');
        setAppearance(appearanceClass ? stripBreakpointPrefix(appearanceClass) : '');
        setCursor(cursorClass ? stripBreakpointPrefix(cursorClass) : '');
        setTouchScroll(touchScrollClass ? stripBreakpointPrefix(touchScrollClass) : '');
        setUserSelect(userSelectClass ? stripBreakpointPrefix(userSelectClass) : '');

        setOutlineType(outlineTypeClass ? stripBreakpointPrefix(outlineTypeClass) : '');
        setOutlineStyle(outlineStyleClass ? stripBreakpointPrefix(outlineStyleClass) : '');

        if (outlineWidthClass) {
            const stripped = stripBreakpointPrefix(outlineWidthClass);
            const { value, unit } = extractBracketValue(stripped);
            setOutlineWidth(value);
            setOutlineWidthUnit(unit);
        } else {
            setOutlineWidth('');
            setOutlineWidthUnit('px');
        }

        // Load object position
        setObjectPosition(objectPositionClass ? stripBreakpointPrefix(objectPositionClass) : '');

        // Load object fit
        setObjectFit(objectFitClass ? stripBreakpointPrefix(objectFitClass) : '');

        // Load accent color
        if (accentColorClass) {
            const stripped = stripBreakpointPrefix(accentColorClass);
            setAccentColor(extractHexColor(stripped));
        } else {
            setAccentColor('');
        }

        // Load outline color
        if (outlineColorClass) {
            const stripped = stripBreakpointPrefix(outlineColorClass);
            setOutlineColor(extractHexColor(stripped));
        } else {
            setOutlineColor('');
        }
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Handle simple select changes (shadow, drop-shadow, blur, etc.)
    // Also handles toggle behavior - if already selected, clicking again deselects
    const handleSelectChange = (value: string, property: string, setter: any, currentValue?: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let simpleClassesToRemove: string[] = [];

        // Toggle behavior: if value is same as current, deselect it
        const finalValue = value === currentValue ? '' : value;

        if (finalValue) {
            const className = `${fullPrefix}${finalValue}`;
            stylesToAdd.push(className);
        }

        // Remove all options of this property
        if (property === 'shadow') {
            simpleClassesToRemove = [
                `${fullPrefix}shadow-xs`,
                `${fullPrefix}shadow-sm`,
                `${fullPrefix}shadow-md`,
                `${fullPrefix}shadow-lg`,
                `${fullPrefix}shadow-xl`,
                `${fullPrefix}shadow-2xl`,
            ];
        } else if (property === 'drop-shadow') {
            simpleClassesToRemove = [
                `${fullPrefix}drop-shadow-xs`,
                `${fullPrefix}drop-shadow-sm`,
                `${fullPrefix}drop-shadow-md`,
                `${fullPrefix}drop-shadow-lg`,
                `${fullPrefix}drop-shadow-xl`,
                `${fullPrefix}drop-shadow-2xl`,
            ];
        } else if (property === 'blur') {
            simpleClassesToRemove = [
                `${fullPrefix}blur-xs`,
                `${fullPrefix}blur-sm`,
                `${fullPrefix}blur-md`,
                `${fullPrefix}blur-lg`,
                `${fullPrefix}blur-xl`,
                `${fullPrefix}blur-2xl`,
            ];
        } else if (property === 'appearance') {
            simpleClassesToRemove = [
                `${fullPrefix}appearance-none`,
                `${fullPrefix}appearance-auto`,
            ];
        } else if (property === 'touch') {
            simpleClassesToRemove = [
                `${fullPrefix}touch-auto`,
                `${fullPrefix}touch-none`,
                `${fullPrefix}touch-pan-x`,
                `${fullPrefix}touch-pan-y`,
                `${fullPrefix}touch-pinch-zoom`,
            ];
        } else if (property === 'select') {
            simpleClassesToRemove = [
                `${fullPrefix}select-auto`,
                `${fullPrefix}select-none`,
                `${fullPrefix}select-text`,
                `${fullPrefix}select-all`,
            ];
        } else if (property === 'outline-type') {
            // Remove only outline presence classes, not other outline- prefixed classes
            simpleClassesToRemove = [
                `${fullPrefix}outline`,
                `${fullPrefix}outline-none`,
            ];
        } else if (property === 'outline-style') {
            // Remove only outline style classes
            simpleClassesToRemove = [
                `${fullPrefix}outline-solid`,
                `${fullPrefix}outline-dashed`,
                `${fullPrefix}outline-dotted`,
                `${fullPrefix}outline-double`,
            ];
        } else if (property === 'cursor') {
            // Cursor has many options, remove all cursor- prefixed classes
            const classes = getTailwindClasses(selectedData.elementId);
            simpleClassesToRemove = classes.filter(c => stripBreakpointPrefix(c).startsWith('cursor-'));
        } else if (property === 'object-position') {
            // Remove only object-position classes, NOT object-fit classes
            simpleClassesToRemove = [
                `${fullPrefix}object-top-left`,
                `${fullPrefix}object-top`,
                `${fullPrefix}object-top-right`,
                `${fullPrefix}object-left`,
                `${fullPrefix}object-center`,
                `${fullPrefix}object-right`,
                `${fullPrefix}object-bottom-left`,
                `${fullPrefix}object-bottom`,
                `${fullPrefix}object-bottom-right`,
            ];
        } else if (property === 'object-fit') {
            // Remove only object-fit classes, NOT object-position classes
            simpleClassesToRemove = [
                `${fullPrefix}object-contain`,
                `${fullPrefix}object-cover`,
                `${fullPrefix}object-fill`,
                `${fullPrefix}object-none`,
            ];
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove,
        });

        setter(finalValue);
    };

    // Handle numeric inputs (opacity, grayscale)
    const handleNumericChange = (value: string, property: string, setter: any) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        let stylesToAdd: string[] = [];
        let simpleClassesToRemove: string[] = [];

        // Get all current classes to find and remove existing opacity/grayscale classes
        const currentClasses = getTailwindClasses(selectedData.elementId);

        // Find all existing numeric utility classes for this property (0-100 range)
        // This handles classes like opacity-0, opacity-5, opacity-10, ..., opacity-100
        for (let i = 0; i <= 100; i += 5) {
            simpleClassesToRemove.push(`${fullPrefix}${property}-${i}`);
        }
        // Also add single digit and specific values (0, 1, 10, 50, 100, etc.)
        [0, 1, 5, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 95, 100].forEach(val => {
            simpleClassesToRemove.push(`${fullPrefix}${property}-${val}`);
        });

        if (value && value !== '') {
            const className = `${fullPrefix}${property}-${value}`;
            stylesToAdd.push(className);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove: [...new Set(simpleClassesToRemove)], // Remove duplicates
        });

        setter(value);
    };

    // Handle outline width with bracket notation (outline-[2px])
    // IMPORTANT: Only removes width classes outline-[...px/em/etc], preserves color classes outline-[#...]
    const handleOutlineWidthChange = (value: string, unit: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const currentClasses = getTailwindClasses(selectedData.elementId);

        // Only remove width classes: outline-[...] where value has NO #
        const widthClassesToRemove = currentClasses.filter(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('outline-[') && !stripped.includes('#');
        });

        let stylesToAdd: string[] = [];

        if (value && value !== '') {
            stylesToAdd.push(`${fullPrefix}outline-[${value}${unit}]`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            prefixesToRemove: [],
            simpleClassesToRemove: widthClassesToRemove,
        });

        setOutlineWidth(value);
        setOutlineWidthUnit(unit);
    };

    // Handle color picker changes for both accent and outline colors
    const handleColorPickerChange = (color: any) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const hexColor = typeof color === 'string' ? color : color.hex;

        if (activeColorMode === 'accent') {
            // Get all current classes and find existing accent color class
            const currentClasses = getTailwindClasses(selectedData.elementId);

            // Find existing accent color class: accent-[ WITH # (e.g., accent-[#454545])
            const existingAccentColor = currentClasses.find(c => {
                const stripped = stripBreakpointPrefix(c);
                // Only match classes starting with accent-[# (color class)
                return stripped.startsWith('accent-[#');
            });

            let stylesToAdd: string[] = [];
            let simpleClassesToRemove: string[] = [];

            // Only remove the existing color class
            if (existingAccentColor) {
                simpleClassesToRemove.push(existingAccentColor);
            }

            // Add new accent color
            const className = `${fullPrefix}accent-[${hexColor}]`;
            stylesToAdd.push(className);

            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd,
                prefixesToRemove: [],
                simpleClassesToRemove,
            });

            setAccentColor(hexColor);
        } else if (activeColorMode === 'outline') {
            const currentClasses = getTailwindClasses(selectedData.elementId);

            // Only remove color classes: outline-[#...] — never touch width classes
            const colorClassesToRemove = currentClasses.filter(c => {
                const stripped = stripBreakpointPrefix(c);
                return stripped.startsWith('outline-[#');
            });

            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [`${fullPrefix}outline-[${hexColor}]`],
                prefixesToRemove: [],
                simpleClassesToRemove: colorClassesToRemove,
            });

            setOutlineColor(hexColor);
        }
    };

    // Handle removing accent color
    const handleRemoveAccentColor = () => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const currentClasses = getTailwindClasses(selectedData.elementId);

        // Find existing accent color class: accent-[ WITH # (always HEX)
        const accentColorClass = currentClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            // Only match classes starting with accent-[# (color class)
            return stripped.startsWith('accent-[#');
        });

        if (accentColorClass) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [],
                prefixesToRemove: [],
                simpleClassesToRemove: [accentColorClass],
            });
            setAccentColor('');
        }
    };

    // Handle removing outline color
    const handleRemoveOutlineColor = () => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const currentClasses = getTailwindClasses(selectedData.elementId);

        // Only match color classes: outline-[#...] — HEX always starts with #
        const outlineColorClass = currentClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('outline-[#');
        });

        if (outlineColorClass) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd: [],
                prefixesToRemove: [],
                simpleClassesToRemove: [outlineColorClass],
            });
            setOutlineColor('');
        }
    };

    return (
        <>
            <div className="grid grid-cols-2 gap-2 p-2">

                <div className="space-y-2">
                    <div className='flex justify-start gap-1 items-center'>
                        <p className="text-xs">Accent Color</p>
                        {accentColor && (
                            <button
                                onClick={handleRemoveAccentColor}
                                className="hover:opacity-70 transition-opacity"
                                title="Remove accent color"
                            >
                                <IoMdClose className='text-[14px]' />
                            </button>
                        )}
                    </div>

                    <button
                        onClick={() => setActiveColorMode(activeColorMode === 'accent' ? null : 'accent')}
                        className={`w-full mx-auto flex items-center justify-start gap-2 border rounded p-1 transition-colors ${activeColorMode === 'accent'
                            ? 'bg-black/80 border-white/50'
                            : 'bg-black/60 border-white/15 hover:border-white/30'
                            }`}
                    >
                        <div
                            className={`w-4 h-4 rounded border-white/15`}
                            style={{ backgroundColor: accentColor || '#ffffff' }}
                        />
                        <p className="text-sm">{accentColor || '#ffffff'}</p>
                    </button>
                </div>

                <div className="space-y-2">
                    <div className='flex justify-start gap-1 items-center'>
                        <p className="text-xs">Outline Color</p>
                        {outlineColor && (
                            <button
                                onClick={handleRemoveOutlineColor}
                                className="hover:opacity-70 transition-opacity"
                                title="Remove outline color"
                            >
                                <IoMdClose className='text-[14px]' />
                            </button>
                        )}
                    </div>
                    <button
                        onClick={() => setActiveColorMode(activeColorMode === 'outline' ? null : 'outline')}
                        className={`w-full mx-auto flex items-center justify-start gap-2 border rounded p-1 transition-colors ${activeColorMode === 'outline'
                            ? 'bg-black/80 border-white/50'
                            : 'bg-black/60 border-white/15 hover:border-white/30'
                            }`}
                    >
                        <div
                            className={`w-4 h-4 rounded border-white/15`}
                            style={{ backgroundColor: outlineColor || '#ffffff' }}
                        />
                        <p className="text-sm">{outlineColor || '#ffffff'}</p>
                    </button>
                </div>

                {activeColorMode && (
                    <div className='my-3 mb-1 col-span-2'>
                        <Chrome
                            color={activeColorMode === 'accent' ? (accentColor || '#ffffff') : (outlineColor || '#ffffff')}
                            onChange={handleColorPickerChange}
                            style={{ backgroundColor: 'black', width: '100%' }}
                        />
                    </div>
                )}

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Shadow</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={shadow}
                            onChange={(e) => handleSelectChange(e.target.value, 'shadow', setShadow, shadow)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="shadow-xs" className="bg-[#18181B] text-white">Extra Small</option>
                            <option value="shadow-sm" className="bg-[#18181B] text-white">Small</option>
                            <option value="shadow-md" className="bg-[#18181B] text-white">Medium</option>
                            <option value="shadow-lg" className="bg-[#18181B] text-white">Large</option>
                            <option value="shadow-xl" className="bg-[#18181B] text-white">Extra Large</option>
                            <option value="shadow-2xl" className="bg-[#18181B] text-white">Extremly Large</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Drop Shadow</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={dropShadow}
                            onChange={(e) => handleSelectChange(e.target.value, 'drop-shadow', setDropShadow, dropShadow)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="drop-shadow-xs" className="bg-[#18181B] text-white">Extra Small</option>
                            <option value="drop-shadow-sm" className="bg-[#18181B] text-white">Small</option>
                            <option value="drop-shadow-md" className="bg-[#18181B] text-white">Medium</option>
                            <option value="drop-shadow-lg" className="bg-[#18181B] text-white">Large</option>
                            <option value="drop-shadow-xl" className="bg-[#18181B] text-white">Extra Large</option>
                            <option value="drop-shadow-2xl" className="bg-[#18181B] text-white">Extremly Large</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Opacity</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={opacity}
                            onChange={(e) => handleNumericChange(e.target.value, 'opacity', setOpacity)}
                            className="outline-none w-full bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            min="0"
                            max="100"
                        />
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Blur</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={blur}
                            onChange={(e) => handleSelectChange(e.target.value, 'blur', setBlur, blur)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="blur-xs" className="bg-[#18181B] text-white">Extra Small</option>
                            <option value="blur-sm" className="bg-[#18181B] text-white">Small</option>
                            <option value="blur-md" className="bg-[#18181B] text-white">Medium</option>
                            <option value="blur-lg" className="bg-[#18181B] text-white">Large</option>
                            <option value="blur-xl" className="bg-[#18181B] text-white">Extra Large</option>
                            <option value="blur-2xl" className="bg-[#18181B] text-white">Extremly Large</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Gray Scale</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={grayScale}
                            onChange={(e) => handleNumericChange(e.target.value, 'grayscale', setGrayScale)}
                            className="outline-none w-full bg-transparent text-white"
                            type="number"
                            placeholder="0"
                            min="0"
                            max="100"
                        />
                    </div>
                </div>


                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Appearance</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={appearance}
                            onChange={(e) => handleSelectChange(e.target.value, 'appearance', setAppearance, appearance)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="appearance-none" className="bg-[#18181B] text-white">None</option>
                            <option value="appearance-auto" className="bg-[#18181B] text-white">Auto</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Cursor</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={cursor}
                            onChange={(e) => handleSelectChange(e.target.value, 'cursor', setCursor, cursor)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="cursor-auto" className="bg-[#18181B] text-white">Auto</option>
                            <option value="cursor-default" className="bg-[#18181B] text-white">Default</option>
                            <option value="cursor-pointer" className="bg-[#18181B] text-white">Pointer</option>
                            <option value="cursor-wait" className="bg-[#18181B] text-white">Wait</option>
                            <option value="cursor-text" className="bg-[#18181B] text-white">Text</option>
                            <option value="cursor-move" className="bg-[#18181B] text-white">Move</option>
                            <option value="cursor-help" className="bg-[#18181B] text-white">Help</option>
                            <option value="cursor-not-allowed" className="bg-[#18181B] text-white">Not Allowed</option>
                            <option value="cursor-none" className="bg-[#18181B] text-white">None</option>
                            <option value="cursor-context-menu" className="bg-[#18181B] text-white">Context Menu</option>
                            <option value="cursor-progress" className="bg-[#18181B] text-white">Progress</option>
                            <option value="cursor-cell" className="bg-[#18181B] text-white">Cell</option>
                            <option value="cursor-crosshair" className="bg-[#18181B] text-white">Crosshair</option>
                            <option value="cursor-vertical-text" className="bg-[#18181B] text-white">Vertical Text</option>
                            <option value="cursor-alias" className="bg-[#18181B] text-white">Alias</option>
                            <option value="cursor-copy" className="bg-[#18181B] text-white">Copy</option>
                            <option value="cursor-no-drop" className="bg-[#18181B] text-white">No Drop</option>
                            <option value="cursor-grab" className="bg-[#18181B] text-white">Grab</option>
                            <option value="cursor-grabbing" className="bg-[#18181B] text-white">Grabbing</option>
                            <option value="cursor-all-scroll" className="bg-[#18181B] text-white">All Scroll</option>
                            <option value="cursor-col-resize" className="bg-[#18181B] text-white">Column Resize</option>
                            <option value="cursor-row-resize" className="bg-[#18181B] text-white">Row Resize</option>
                            <option value="cursor-n-resize" className="bg-[#18181B] text-white">North Resize</option>
                            <option value="cursor-e-resize" className="bg-[#18181B] text-white">East Resize</option>
                            <option value="cursor-s-resize" className="bg-[#18181B] text-white">South Resize</option>
                            <option value="cursor-w-resize" className="bg-[#18181B] text-white">West Resize</option>
                            <option value="cursor-ne-resize" className="bg-[#18181B] text-white">North East Resize</option>
                            <option value="cursor-nw-resize" className="bg-[#18181B] text-white">North West Resize</option>
                            <option value="cursor-se-resize" className="bg-[#18181B] text-white">South East Resize</option>
                            <option value="cursor-sw-resize" className="bg-[#18181B] text-white">South West Resize</option>
                            <option value="cursor-ew-resize" className="bg-[#18181B] text-white">East West Resize</option>
                            <option value="cursor-ns-resize" className="bg-[#18181B] text-white">North South Resize</option>
                            <option value="cursor-nesw-resize" className="bg-[#18181B] text-white">NE SW Resize</option>
                            <option value="cursor-nwse-resize" className="bg-[#18181B] text-white">NW SE Resize</option>
                            <option value="cursor-zoom-in" className="bg-[#18181B] text-white">Zoom In</option>
                            <option value="cursor-zoom-out" className="bg-[#18181B] text-white">Zoom Out</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Touch Scroll Action</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={touchScroll}
                            onChange={(e) => handleSelectChange(e.target.value, 'touch', setTouchScroll, touchScroll)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="touch-auto" className="bg-[#18181B] text-white">Auto</option>
                            <option value="touch-none" className="bg-[#18181B] text-white">None</option>
                            <option value="touch-pan-x" className="bg-[#18181B] text-white">Pan X</option>
                            <option value="touch-pan-y" className="bg-[#18181B] text-white">Pan Y</option>
                            <option value="touch-pinch-zoom" className="bg-[#18181B] text-white">Pinch Zoom</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">User Select</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={userSelect}
                            onChange={(e) => handleSelectChange(e.target.value, 'select', setUserSelect, userSelect)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="select-auto" className="bg-[#18181B] text-white">Auto</option>
                            <option value="select-none" className="bg-[#18181B] text-white">None</option>
                            <option value="select-text" className="bg-[#18181B] text-white">Text</option>
                            <option value="select-all" className="bg-[#18181B] text-white">All</option>
                        </select>
                    </div>
                </div>


                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Outline</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={outlineType}
                            onChange={(e) => handleSelectChange(e.target.value, 'outline-type', setOutlineType, outlineType)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="outline" className="bg-[#18181B] text-white">Outline</option>
                            <option value="outline-none" className="bg-[#18181B] text-white">None</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Outline Style</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={outlineStyle}
                            onChange={(e) => handleSelectChange(e.target.value, 'outline-style', setOutlineStyle, outlineStyle)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="outline-solid" className="bg-[#18181B] text-white">Solid</option>
                            <option value="outline-dashed" className="bg-[#18181B] text-white">Dashed</option>
                            <option value="outline-dotted" className="bg-[#18181B] text-white">Dotted</option>
                            <option value="outline-double" className="bg-[#18181B] text-white">Double</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2">
                    <p className="text-xs">Outline Width</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={outlineWidth}
                            onChange={(e) => handleOutlineWidthChange(e.target.value, outlineWidthUnit)}
                            className="outline-none w-[68px] bg-transparent text-white"
                            type="number"
                            placeholder="0"
                        />
                        <select
                            value={outlineWidthUnit}
                            onChange={(e) => handleOutlineWidthChange(outlineWidth, e.target.value)}
                            className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        >
                            {units.map((unit) => (
                                <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Object Position</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={objectPosition}
                            onChange={(e) => handleSelectChange(e.target.value, 'object-position', setObjectPosition, objectPosition)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="object-top-left" className="bg-[#18181B] text-white">Top Left</option>
                            <option value="object-top" className="bg-[#18181B] text-white">Top</option>
                            <option value="object-top-right" className="bg-[#18181B] text-white">Top Right</option>
                            <option value="object-left" className="bg-[#18181B] text-white">Left</option>
                            <option value="object-center" className="bg-[#18181B] text-white">Center</option>
                            <option value="object-right" className="bg-[#18181B] text-white">Right</option>
                            <option value="object-bottom-left" className="bg-[#18181B] text-white">Bottom Left</option>
                            <option value="object-bottom" className="bg-[#18181B] text-white">Bottom</option>
                            <option value="object-bottom-right" className="bg-[#18181B] text-white">Bottom Right</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Object Fit</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={objectFit}
                            onChange={(e) => handleSelectChange(e.target.value, 'object-fit', setObjectFit, objectFit)}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="object-contain" className="bg-[#18181B] text-white">Contain</option>
                            <option value="object-cover" className="bg-[#18181B] text-white">Cover</option>
                            <option value="object-fill" className="bg-[#18181B] text-white">Fill</option>
                            <option value="object-none" className="bg-[#18181B] text-white">None</option>
                        </select>
                    </div>
                </div>

            </div>
        </>
    )
}