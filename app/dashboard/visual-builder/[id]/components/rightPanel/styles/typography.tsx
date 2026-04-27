'use client';

import { useEffect, useState } from 'react';
import { useStates } from '../../../hook/useStates';
import { IoMdClose } from "react-icons/io";
import ColorPicker from '@/shared/components/globalComponents/colorPicker';

interface TypographyState {
    fontSize: { value: string; unit: string };
    fontWeight: string;
    lineHeight: { value: string; unit: string };
    spacing: { value: string; unit: string };
    align: string;
    verticalAlign: string;
    fontStyle: string;
    textTransform: string;
    textWrap: string;
    wordBreak: string;
    textColor: string;
    textOpacity: number;
    decorationColor: string;
    decorationOpacity: number;
}

export default function Typography({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string }) {
    const { getBreakpointPrefix } = useStates();

    // Get the full prefix (breakpoint + state)
    const fullPrefix = getBreakpointPrefix(activeBreakpoint, stateType);

    const [state, setState] = useState<TypographyState>({
        fontSize: { value: '', unit: units[0] || 'px' },
        fontWeight: '',
        lineHeight: { value: '', unit: units[0] || 'px' },
        spacing: { value: '', unit: units[0] || 'px' },
        align: '',
        verticalAlign: '',
        fontStyle: '',
        textTransform: '',
        textWrap: '',
        wordBreak: '',
        textColor: '',
        textOpacity: 100,
        decorationColor: '',
        decorationOpacity: 100,
    });

    const [activeColorMode, setActiveColorMode] = useState<'text' | 'decoration' | null>(null);

    // Helper: Detect what type of typography class this is
    const detectTypographyClassType = (cls: string): 'fontSize' | 'lineHeight' | 'fontWeight' | 'textColor' | 'decorationColor' | 'spacing' | 'align' | 'verticalAlign' | 'fontStyle' | 'textTransform' | 'textWrap' | 'wordBreak' | 'none' => {
        // Font size: text-[digits+unit] (numeric only, no #)
        if (/^text-\[\d/.test(cls) && !cls.includes('#')) return 'fontSize';

        // Text color: text-[#...] or text-[#...]/[...%]
        if (/^text-\[#/.test(cls)) return 'textColor';

        // Decoration color: decoration-[#...] or decoration-[#...]/[...%]
        if (/^decoration-\[#/.test(cls)) return 'decorationColor';

        // Font weight
        if (/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(cls)) return 'fontWeight';

        // Spacing: tracking-[...]
        if (/^tracking-\[/.test(cls)) return 'spacing';

        // Text align
        if (/^text-(left|center|right|justify)$/.test(cls)) return 'align';

        // Vertical align
        if (/^align-(top|middle|bottom)$/.test(cls)) return 'verticalAlign';

        // Font style
        if (/^(italic|underline|line-through|overline)$/.test(cls)) return 'fontStyle';

        // Text transform
        if (/^(normal-case|uppercase|lowercase|capitalize)$/.test(cls)) return 'textTransform';

        // Text wrap
        if (/^text-(wrap|nowrap|balance|pretty)$/.test(cls)) return 'textWrap';

        // Word break
        if (/^break-(normal|all|keep)$/.test(cls)) return 'wordBreak';

        return 'none';
    };

    // Helper: Group typography classes by type
    const getTypographyClassesByType = (classes: string[]) => {
        const result: Record<string, string[]> = {
            fontSize: [],
            lineHeight: [],
            fontWeight: [],
            textColor: [],
            decorationColor: [],
            spacing: [],
            align: [],
            verticalAlign: [],
            fontStyle: [],
            textTransform: [],
            textWrap: [],
            wordBreak: [],
        };

        classes.forEach(cls => {
            const type = detectTypographyClassType(cls);
            if (type !== 'none') {
                result[type].push(cls);
            }
        });

        return result;
    };

    // Load existing styles from element
    useEffect(() => {
        if (!editorRef?.current) return;
        const editor = editorRef.current;
        const component = editor.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Always start with fresh/default state, don't copy previous values
        const newState: TypographyState = {
            fontSize: { value: '', unit: units[0] || 'px' },
            fontWeight: '',
            lineHeight: { value: '', unit: units[0] || 'px' },
            spacing: { value: '', unit: units[0] || 'px' },
            align: '',
            verticalAlign: '',
            fontStyle: '',
            textTransform: '',
            textWrap: '',
            wordBreak: '',
            textColor: '',
            textOpacity: 100,
            decorationColor: '',
            decorationOpacity: 100,
        };

        classes.forEach((cls: string) => {
            // Check if this class matches the current state prefix
            if (!cls.startsWith(fullPrefix)) {
                return; // Skip classes that don't match current state
            }

            // Strip the prefix to get the base class name
            const baseClass = cls.substring(fullPrefix.length);

            // Font size and line height: text-[value] or text-[value]/[value]
            // Only process if it starts with text-[digit (numeric, not color)
            if (baseClass.startsWith('text-[') && /^text-\[\d/.test(baseClass)) {
                const fontSizeMatch = baseClass.match(/text-\[([^\/\]]+)\]/);
                const lineHeightMatch = baseClass.match(/text-\[[^\]]+\]\/\[([^\]]+)\]/);

                // Extract font size if present (only numeric patterns, NOT colors)
                if (fontSizeMatch && !baseClass.includes('/')) {
                    const fullValue = fontSizeMatch[1];
                    // Must be numeric format, not a color
                    if (!fullValue.startsWith('#')) {
                        const valueUnitMatch = fullValue.match(/^([\d.]+)([a-z%]+)$/);
                        if (valueUnitMatch) {
                            newState.fontSize = { value: valueUnitMatch[1], unit: valueUnitMatch[2] };
                        }
                    }
                }

                // Extract line height if present (combined with font size)
                if (lineHeightMatch) {
                    const fullValue = lineHeightMatch[1];
                    const valueUnitMatch = fullValue.match(/^([\d.]+)([a-z%]+)$/);
                    if (valueUnitMatch) {
                        newState.lineHeight = { value: valueUnitMatch[1], unit: valueUnitMatch[2] };
                    }
                    // Also extract font size from the combined class
                    if (fontSizeMatch) {
                        const fsValue = fontSizeMatch[1];
                        const fsMatch = fsValue.match(/^([\d.]+)([a-z%]+)$/);
                        if (fsMatch) {
                            newState.fontSize = { value: fsMatch[1], unit: fsMatch[2] };
                        }
                    }
                }
            }

            // Text color: text-[#...] or text-[#...]/[...%]
            // Extract color and opacity
            if (baseClass.startsWith('text-[#')) {
                // Match format: text-[#XXXXXX] or text-[#XXXXXX]/[N%]
                const fullMatch = baseClass.match(/^text-\[(#[0-9a-f]{6})\](?:\/\[(\d+)%\])?$/i);
                if (fullMatch) {
                    newState.textColor = fullMatch[1].toLowerCase();
                    newState.textOpacity = fullMatch[2] ? parseInt(fullMatch[2]) : 100;
                }
            }

            // Decoration color: decoration-[#...] or decoration-[#...]/[...%]
            if (baseClass.startsWith('decoration-[#')) {
                // Match format: decoration-[#XXXXXX] or decoration-[#XXXXXX]/[N%]
                const fullMatch = baseClass.match(/^decoration-\[(#[0-9a-f]{6})\](?:\/\[(\d+)%\])?$/i);
                if (fullMatch) {
                    newState.decorationColor = fullMatch[1].toLowerCase();
                    newState.decorationOpacity = fullMatch[2] ? parseInt(fullMatch[2]) : 100;
                }
            }

            // Font weight (exact prefix match to avoid catching text-* classes)
            if (/^font-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(baseClass)) {
                newState.fontWeight = baseClass;
            }

            // Spacing: tracking-[value]
            if (baseClass.startsWith('tracking-[')) {
                const spacingMatch = baseClass.match(/^tracking-\[([^\]]+)\]$/);
                if (spacingMatch) {
                    const fullValue = spacingMatch[1];
                    const valueUnitMatch = fullValue.match(/^([\d.]+|-[\d.]+)([a-z%]+)$/);
                    if (valueUnitMatch) {
                        newState.spacing = { value: valueUnitMatch[1], unit: valueUnitMatch[2] };
                    }
                }
            }

            // Text align (exact match to avoid catching text-* with brackets)
            if (/^text-(left|center|right|justify)$/.test(baseClass)) {
                newState.align = baseClass;
            }

            // Vertical align
            if (/^align-(top|middle|bottom)$/.test(baseClass)) {
                newState.verticalAlign = baseClass;
            }

            // Font style
            if (/^(italic|underline|line-through|overline)$/.test(baseClass)) {
                newState.fontStyle = baseClass;
            }

            // Text transform
            if (/^(normal-case|uppercase|lowercase|capitalize)$/.test(baseClass)) {
                newState.textTransform = baseClass;
            }

            // Text wrap (exact match to avoid catching text-* with brackets)
            if (/^text-(wrap|nowrap|balance|pretty)$/.test(baseClass)) {
                newState.textWrap = baseClass;
            }

            // Word break
            if (/^break-(normal|all|keep)$/.test(baseClass)) {
                newState.wordBreak = baseClass;
            }
        });

        setState(newState);
    }, [selectedData, editorRef, fullPrefix]);

    const handleFontSizeChange = (value: string, unit?: string) => {
        const newValue = value || '';
        const newUnit = unit !== undefined ? unit : state.fontSize.unit;

        setState(prev => ({
            ...prev,
            fontSize: { value: newValue, unit: newUnit }
        }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match old classes with the SAME breakpoint/state prefix
        const oldPattern = fullPrefix
            ? `^${fullPrefix.replace(/[[\]]/g, '\\$&')}text-\\[\\d`
            : `^text-\\[\\d`;

        // Keep ALL classes except old fontSize classes with the same prefix
        const updatedClasses = classes.filter((c: string) => {
            if (new RegExp(oldPattern).test(c) && !c.includes('/')) {
                return false; // Remove old font size
            }
            return true;
        });

        if (newValue.trim()) {
            // Add new font size with the state prefix
            const newFontSizeClass = `${fullPrefix}text-[${newValue}${newUnit}]`;
            updatedClasses.push(newFontSizeClass);
        }

        // ✅ Use setClass directly to avoid updateStyles conflicts
        component.setClass(updatedClasses);
    };

    const handleLineHeightChange = (value: string, unit?: string) => {
        const newValue = value || '';
        const newUnit = unit !== undefined ? unit : state.lineHeight.unit;

        setState(prev => ({
            ...prev,
            lineHeight: { value: newValue, unit: newUnit }
        }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match old classes with the SAME breakpoint/state prefix
        const oldPattern = fullPrefix
            ? `^${fullPrefix.replace(/[[\]]/g, '\\$&')}text-\\[`
            : `^text-\\[`;

        // Keep ALL classes except old fontSize/lineHeight classes with the same prefix
        const updatedClasses = classes.filter((c: string) => {
            if (new RegExp(oldPattern).test(c)) {
                return false; // Remove old text-[ classes with same prefix
            }
            return true;
        });

        if (newValue.trim() && state.fontSize.value.trim()) {
            // Add new line height combined with font size
            const newLineHeightClass = `${fullPrefix}text-[${state.fontSize.value}${state.fontSize.unit}]/[${newValue}${newUnit}]`;
            updatedClasses.push(newLineHeightClass);
        } else if (newValue.trim()) {
            // If only line height is set, still add it
            const newLineHeightClass = `${fullPrefix}text-[1em]/[${newValue}${newUnit}]`;
            updatedClasses.push(newLineHeightClass);
        } else if (state.fontSize.value.trim()) {
            // Keep font size without line height
            const newFontSizeClass = `${fullPrefix}text-[${state.fontSize.value}${state.fontSize.unit}]`;
            updatedClasses.push(newFontSizeClass);
        }

        // ✅ Use setClass directly to avoid updateStyles conflicts
        component.setClass(updatedClasses);
    };

    const handleWeightChange = (value: string) => {
        // Toggle behavior: if clicking the same value, deselect it
        if (value === state.fontWeight) {
            setState(prev => ({ ...prev, fontWeight: '' }));
            value = '';
        } else {
            setState(prev => ({ ...prev, fontWeight: value }));
        }

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match old font-weight classes with the SAME breakpoint/state prefix
        const oldPattern = fullPrefix
            ? `^${fullPrefix.replace(/[[\]]/g, '\\$&')}font-`
            : `^font-`;

        // Keep ALL classes except old font-weight classes with the same prefix
        const updatedClasses = classes.filter((c: string) => {
            if (new RegExp(oldPattern).test(c)) {
                return false; // Remove old font classes with same prefix
            }
            return true;
        });

        if (value) {
            updatedClasses.push(`${fullPrefix}${value}`);
        }

        // ✅ Use setClass directly to avoid updateStyles conflicts
        component.setClass(updatedClasses);
    };

    const handleSpacingChange = (value: string, unit?: string) => {
        const newValue = value || '';
        const newUnit = unit || state.spacing.unit;

        setState(prev => ({
            ...prev,
            spacing: { value: newValue, unit: newUnit }
        }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match old tracking classes with the SAME breakpoint/state prefix
        const oldPattern = fullPrefix
            ? `^${fullPrefix.replace(/[[\]]/g, '\\$&')}tracking-\\[`
            : `^tracking-\\[`;

        // Keep ALL classes except old tracking classes with the same prefix
        const updatedClasses = classes.filter((c: string) => {
            if (new RegExp(oldPattern).test(c)) {
                return false; // Remove old tracking classes with same prefix
            }
            return true;
        });

        if (newValue.trim()) {
            const newSpacingClass = `${fullPrefix}tracking-[${newValue}${newUnit}]`;
            updatedClasses.push(newSpacingClass);
        }

        // ✅ Use setClass directly to avoid updateStyles conflicts
        component.setClass(updatedClasses);
    };

    const handleSimpleStyleChange = (value: string, property: 'align' | 'verticalAlign' | 'fontStyle' | 'textTransform' | 'textWrap' | 'wordBreak') => {
        // Toggle behavior: if clicking the same value, deselect it
        let newValue = value;
        if (value === state[property]) {
            newValue = '';
        }

        setState(prev => ({ ...prev, [property]: newValue }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Define regex patterns for each property type
        const propertyPatterns: Record<string, RegExp> = {
            align: /^text-(left|center|right|justify)$/,
            verticalAlign: /^align-(top|middle|bottom)$/,
            fontStyle: /^(italic|underline|line-through|overline)$/,
            textTransform: /^(normal-case|uppercase|lowercase|capitalize)$/,
            textWrap: /^text-(wrap|nowrap|balance|pretty)$/,
            wordBreak: /^break-(normal|all|keep)$/,
        };

        const pattern = propertyPatterns[property];

        // Build pattern to match old classes with the SAME breakpoint/state prefix
        const patternStr = pattern.source;
        const oldPattern = fullPrefix
            ? `^${fullPrefix.replace(/[[\]]/g, '\\$&')}${patternStr}`
            : `^${patternStr}`;

        // Keep ALL classes except the old value for this property with same prefix
        const updatedClasses = classes.filter((c: string) => {
            if (new RegExp(oldPattern).test(c)) {
                return false; // Remove old class with same prefix
            }
            return true;
        });

        if (newValue) {
            updatedClasses.push(`${fullPrefix}${newValue}`);
        }

        // ✅ Use setClass directly to avoid updateStyles conflicts
        component.setClass(updatedClasses);
    };

    const handleTextColorChange = (hex: string, rgba: any) => {
        const lowerHex = hex.toLowerCase(); // Keep hex lowercase
        const opacity = rgba.a; // Already 0-100 from color picker
        setState(prev => ({ ...prev, textColor: lowerHex, textOpacity: opacity }));
        updateTextColorClass(lowerHex, opacity);
    };

    const updateTextColorClass = (hex: string, opacity: number) => {
        if (!editorRef?.current || !hex) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];
        const newColorClass = opacity < 100
            ? `${fullPrefix}text-[${hex}]/[${opacity}%]`
            : `${fullPrefix}text-[${hex}]`;

        // Build pattern to match old text-[#...] classes (with or without opacity) with the SAME breakpoint/state prefix
        const escapedPrefix = fullPrefix.replace(/[[\]]/g, '\\$&');
        const oldPattern = new RegExp(`^${escapedPrefix}text-\\[#[0-9a-f]{6}\\](?:\\\/\\[\\d+%\\])?$`, 'i');

        // ✅ Use direct setClass for color to avoid conflicts with other handlers
        const updatedClasses = classes.filter((c: string) => !oldPattern.test(c));
        updatedClasses.push(newColorClass);
        component.setClass(updatedClasses);
    };

    const handleDecorationColorChange = (hex: string, rgba: any) => {
        const lowerHex = hex.toLowerCase(); // Keep hex lowercase
        const opacity = rgba.a; // Already 0-100 from color picker
        setState(prev => ({ ...prev, decorationColor: lowerHex, decorationOpacity: opacity }));
        updateDecorationColorClass(lowerHex, opacity);
    };

    const updateDecorationColorClass = (hex: string, opacity: number) => {
        if (!editorRef?.current || !hex) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];
        const newColorClass = opacity < 100
            ? `${fullPrefix}decoration-[${hex}]/[${opacity}%]`
            : `${fullPrefix}decoration-[${hex}]`;

        // Build pattern to match old decoration-[#...] classes (with or without opacity) with the SAME breakpoint/state prefix
        const escapedPrefix = fullPrefix.replace(/[[\]]/g, '\\$&');
        const oldPattern = new RegExp(`^${escapedPrefix}decoration-\\[#[0-9a-f]{6}\\](?:\\\/\\[\\d+%\\])?$`, 'i');

        // ✅ Use direct setClass for color to avoid conflicts with other handlers
        const updatedClasses = classes.filter((c: string) => !oldPattern.test(c));
        updatedClasses.push(newColorClass);
        component.setClass(updatedClasses);
    };

    const handleColorPickerChange = (hex: string, rgba: any) => {
        const lowerHex = hex.toLowerCase(); // Keep hex lowercase
        if (activeColorMode === 'text') {
            handleTextColorChange(lowerHex, rgba);
        } else if (activeColorMode === 'decoration') {
            handleDecorationColorChange(lowerHex, rgba);
        }
    };

    const handleRemoveTextColor = () => {
        setState(prev => ({ ...prev, textColor: '', textOpacity: 100 }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match text-[#...] classes (with or without opacity) with the SAME breakpoint/state prefix
        const escapedPrefix = fullPrefix.replace(/[[\]]/g, '\\$&');
        const oldPattern = new RegExp(`^${escapedPrefix}text-\\[#[0-9a-f]{6}\\](?:\\\/\\[\\d+%\\])?$`, 'i');

        // ✅ Use direct setClass to remove color
        const updatedClasses = classes.filter((c: string) => !oldPattern.test(c));
        component.setClass(updatedClasses);

        if (activeColorMode === 'text') {
            setActiveColorMode(null);
        }
    };

    const handleRemoveDecorationColor = () => {
        setState(prev => ({ ...prev, decorationColor: '', decorationOpacity: 100 }));

        if (!editorRef?.current) return;
        const component = editorRef.current.getSelected();
        if (!component) return;

        const classes = component.getClasses() || [];

        // Build pattern to match decoration-[#...] classes (with or without opacity) with the SAME breakpoint/state prefix
        const escapedPrefix = fullPrefix.replace(/[[\]]/g, '\\$&');
        const oldPattern = new RegExp(`^${escapedPrefix}decoration-\\[#[0-9a-f]{6}\\](?:\\\/\\[\\d+%\\])?$`, 'i');

        // ✅ Use direct setClass to remove color
        const updatedClasses = classes.filter((c: string) => !oldPattern.test(c));
        component.setClass(updatedClasses);

        if (activeColorMode === 'decoration') {
            setActiveColorMode(null);
        }
    };

    return (
        <div className="p-2 grid grid-cols-2 gap-2">

            <div className="space-y-2">
                <div className='flex justify-start gap-1 items-center'>
                    <p className="text-xs">Text Color</p>
                    {state.textColor && (
                        <button
                            onClick={handleRemoveTextColor}
                            className="hover:opacity-70 transition-opacity"
                            title="Remove text color"
                        >
                            <IoMdClose className='text-[14px]' />
                        </button>
                    )}
                </div>

                <button
                    onClick={() => setActiveColorMode(activeColorMode === 'text' ? null : 'text')}
                    className={`w-full mx-auto flex items-center justify-start gap-2 border rounded p-1 transition-colors ${activeColorMode === 'text'
                        ? 'bg-black/80 border-white/50'
                        : 'bg-black/60 border-white/15 hover:border-white/30'
                        }`}
                >
                    <div
                        className={`w-4 h-4 rounded border-white/15`}
                        style={{ backgroundColor: state.textColor || '#ffffff', opacity: state.textOpacity / 100 }}
                    />
                    <div className="flex flex-col text-left">
                        <p className="text-sm">{state.textColor || '#ffffff'}</p>
                        {state.textOpacity < 100 && <p className="text-xs text-gray-400"></p>}
                    </div>
                </button>


            </div>

            <div className="space-y-2">
                <div className='flex justify-start gap-1 items-center'>
                    <p className="text-xs">Decoration Color</p>
                    {state.decorationColor && (
                        <button
                            onClick={handleRemoveDecorationColor}
                            className="hover:opacity-70 transition-opacity"
                            title="Remove decoration color"
                        >
                            <IoMdClose className='text-[14px]' />
                        </button>
                    )}
                </div>
                <button
                    onClick={() => setActiveColorMode(activeColorMode === 'decoration' ? null : 'decoration')}
                    className={`w-full mx-auto flex items-center justify-start gap-2 border rounded p-1 transition-colors ${activeColorMode === 'decoration'
                        ? 'bg-black/80 border-white/50'
                        : 'bg-black/60 border-white/15 hover:border-white/30'
                        }`}
                >
                    <div
                        className={`w-4 h-4 rounded border-white/15`}
                        style={{ backgroundColor: state.decorationColor || '#ffffff', opacity: state.decorationOpacity / 100 }}
                    />
                    <div className="flex flex-col text-left">
                        <p className="text-sm">{state.decorationColor || '#ffffff'}</p>
                        {state.decorationOpacity < 100 && <p className="text-xs text-gray-400"></p>}
                    </div>
                </button>


            </div>

            {activeColorMode && (
                <div className='m-1 col-span-2'>
                    <ColorPicker
                        initialColor={activeColorMode === 'text' ? (state.textColor || '#ffffff') : (state.decorationColor || '#ffffff')}
                        onChange={handleColorPickerChange}
                    />
                </div>
            )}

            <div className="space-y-2">
                <p className="text-xs">Font Size</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                    <input
                        className="outline-none w-[68px] bg-transparent text-white"
                        type="number"
                        placeholder="0"
                        value={state.fontSize.value}
                        onChange={(e) => handleFontSizeChange(e.target.value)}
                    />
                    <select
                        className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={state.fontSize.unit}
                        onChange={(e) => handleFontSizeChange(state.fontSize.value, e.target.value)}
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
                <p className="text-xs">Weight</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.fontWeight}
                        onChange={(e) => handleWeightChange(e.target.value)}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="font-thin" className="bg-[#18181B] text-white">Thin</option>
                        <option value="font-extralight" className="bg-[#18181B] text-white">Extra Light</option>
                        <option value="font-light" className="bg-[#18181B] text-white">Light</option>
                        <option value="font-normal" className="bg-[#18181B] text-white">Normal</option>
                        <option value="font-medium" className="bg-[#18181B] text-white">Medium</option>
                        <option value="font-semibold" className="bg-[#18181B] text-white">Semi Bold</option>
                        <option value="font-bold" className="bg-[#18181B] text-white">Bold</option>
                        <option value="font-extrabold" className="bg-[#18181B] text-white">Extra Bold</option>
                        <option value="font-black" className="bg-[#18181B] text-white">Black</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-xs">Line Height</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                    <input
                        className="outline-none w-[68px] bg-transparent text-white"
                        type="number"
                        placeholder="0"
                        value={state.lineHeight.value}
                        onChange={(e) => handleLineHeightChange(e.target.value)}
                    />
                    <select
                        className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={state.lineHeight.unit}
                        onChange={(e) => handleLineHeightChange(state.lineHeight.value, e.target.value)}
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
                <p className="text-xs">Spacing</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                    <input
                        className="outline-none w-[68px] bg-transparent text-white"
                        type="number"
                        placeholder="0"
                        value={state.spacing.value}
                        onChange={(e) => handleSpacingChange(e.target.value)}
                    />
                    <select
                        className={`text-xs cursor-pointer mt-[-4px] bg-transparent border-0 outline-none appearance-none text-gray-400 hover:text-white`}
                        value={state.spacing.unit}
                        onChange={(e) => handleSpacingChange(state.spacing.value, e.target.value)}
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
                <p className="text-xs">Align</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.align}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'align')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="text-left" className="bg-[#18181B] text-white">Start</option>
                        <option value="text-center" className="bg-[#18181B] text-white">Center</option>
                        <option value="text-right" className="bg-[#18181B] text-white">End</option>
                        <option value="text-justify" className="bg-[#18181B] text-white">Justify</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2 col-span-1">
                <p className="text-xs">Vertical Align</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.verticalAlign}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'verticalAlign')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="align-top" className="bg-[#18181B] text-white">Top</option>
                        <option value="align-middle" className="bg-[#18181B] text-white">Middle</option>
                        <option value="align-bottom" className="bg-[#18181B] text-white">Bottom</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2 col-span-1">
                <p className="text-xs">Font Style</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.fontStyle}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'fontStyle')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="italic" className="bg-[#18181B] text-white">Italic</option>
                        <option value="underline" className="bg-[#18181B] text-white">Underline</option>
                        <option value="line-through" className="bg-[#18181B] text-white">Line Through</option>
                        <option value="overline" className="bg-[#18181B] text-white">Over Line</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2 col-span-1">
                <p className="text-xs">Text Transform</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.textTransform}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'textTransform')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="normal-case" className="bg-[#18181B] text-white">Normal Case</option>
                        <option value="uppercase" className="bg-[#18181B] text-white">Uppercase</option>
                        <option value="lowercase" className="bg-[#18181B] text-white">Lowercase</option>
                        <option value="capitalize" className="bg-[#18181B] text-white">Capitalize</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2 col-span-1">
                <p className="text-xs">Text Wrap</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.textWrap}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'textWrap')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="text-wrap" className="bg-[#18181B] text-white">Wrap</option>
                        <option value="text-nowrap" className="bg-[#18181B] text-white">No Wrap</option>
                        <option value="text-balance" className="bg-[#18181B] text-white">Balance</option>
                        <option value="text-pretty" className="bg-[#18181B] text-white">Pretty</option>
                    </select>
                </div>
            </div>

            <div className="space-y-2 col-span-1">
                <p className="text-xs">Word Break</p>
                <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                    <select
                        className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        value={state.wordBreak}
                        onChange={(e) => handleSimpleStyleChange(e.target.value, 'wordBreak')}
                    >
                        <option value="" className="bg-[#18181B] text-white">Select</option>
                        <option value="break-normal" className="bg-[#18181B] text-white">Normal</option>
                        <option value="break-all" className="bg-[#18181B] text-white">All</option>
                        <option value="break-keep" className="bg-[#18181B] text-white">Keep</option>
                    </select>
                </div>
            </div>
        </div>
    );
}