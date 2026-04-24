import { useState, useEffect } from "react";

// icons
import { IoIosColorPalette, IoMdImage, IoMdClose } from "react-icons/io";
import { MdOutlineGradient } from "react-icons/md";
import { FaImage, FaMinus } from "react-icons/fa6";
import { Chrome } from '@uiw/react-color';
import { IoMdAdd } from "react-icons/io";
import { useTailwindClasses } from "../../../hook/useTailwindClasses";
import AssetSelection from "../../assetSelection";

export default function Background({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string }) {
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);

    const [color, setColor] = useState('');
    const [backgroundColorPickerOpen, setBackgroundColorPickerOpen] = useState(false);
    const [option, setOption] = useState("color");

    // Backdrop state
    const [backdropValue, setBackdropValue] = useState('');
    const [backdropUnit, setBackdropUnit] = useState(units?.[0] || 'px');

    // Background image state
    const [imageUrl, setImageUrl] = useState('');
    const [bgRepeat, setBgRepeat] = useState('');
    const [bgSize, setBgSize] = useState('');
    const [bgPosition, setBgPosition] = useState('');
    const [bgClip, setBgClip] = useState('');
    const [isAssetSelectionOpen, setIsAssetSelectionOpen] = useState(false);

    // Mask state
    const [maskUrl, setMaskUrl] = useState('');
    const [assetSelectionMode, setAssetSelectionMode] = useState(''); // 'image' or 'mask'

    // Gradient state
    const [gradientPath, setGradientPath] = useState('');
    const [gradientStops, setGradientStops] = useState<Array<{ position: string; color: string }>>([
        { position: '0%', color: '#6366f1' },
        { position: '50%', color: '#0ea5e9' },
        { position: '100%', color: '#10b981' }
    ]);
    const [selectedStopIndex, setSelectedStopIndex] = useState(0);
    const [gradientPickerOpen, setGradientPickerOpen] = useState(false);
    const [gradientColor, setGradientColor] = useState('#6366f1');

    // Get breakpoint prefix like in borders.tsx
    const getBreakpointPrefix = (breakpoint?: any, stateTypeParam: string = "state"): string => {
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
        if (stateTypeParam === "hover") {
            prefix += "hover:";
        }

        return prefix;
    };

    // Extract value and unit from class like "backdrop-blur-[10px]" => {value: "10", unit: "px"}
    const extractValueAndUnit = (className: string) => {
        const match = className.match(/\[(.+?)\]/);
        if (!match) return { value: "", unit: "px" };
        const fullValue = match[1];
        const unitMatch = fullValue.match(/(px|%|em|rem|vw|vh)$/);
        const unit = unitMatch ? unitMatch[1] : "px";
        const value = fullValue.replace(/px|%|em|rem|vw|vh/g, "");
        return { value, unit };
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
            setBackdropValue('');
            setBackdropUnit(units?.[0] || 'px');
            setColor('');
            setImageUrl('');
            setMaskUrl('');
            setBgRepeat('');
            setBgSize('');
            setBgPosition('');
            setBgClip('');
            setGradientPath('to-r');
            setGradientStops([
                { position: '0%', color: '#6366f1' },
                { position: '50%', color: '#0ea5e9' },
                { position: '100%', color: '#10b981' }
            ]);
            return;
        }

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Load backdrop blur with value and unit
        const backdropClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("backdrop-blur-["));
        if (backdropClass) {
            const { value, unit } = extractValueAndUnit(stripBreakpointPrefix(backdropClass));
            setBackdropValue(value);
            setBackdropUnit(unit);
        } else {
            setBackdropValue('');
            setBackdropUnit(units?.[0] || 'px');
        }

        // Load background color from Tailwind classes
        const bgColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
        });
        if (bgColorClass) {
            const colorMatch = stripBreakpointPrefix(bgColorClass).match(/\[#([0-9A-Fa-f]{3,6})\]/);
            if (colorMatch) {
                const hexColor = `#${colorMatch[1]}`;
                setColor(hexColor);
            }
        } else {
            setColor('');
        }

        // Load background image from Tailwind classes
        const bgImageClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[url\(.+?\)\]$/);
        });
        if (bgImageClass) {
            const urlMatch = stripBreakpointPrefix(bgImageClass).match(/\[url\((.+?)\)\]/);
            if (urlMatch) {
                setImageUrl(urlMatch[1]);
            }
        } else {
            setImageUrl('');
        }

        // Load mask from Tailwind classes
        const maskClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^mask-\[url\(.+?\)\]$/);
        });
        if (maskClass) {
            const urlMatch = stripBreakpointPrefix(maskClass).match(/\[url\((.+?)\)\]/);
            if (urlMatch) {
                setMaskUrl(urlMatch[1]);
            }
        } else {
            setMaskUrl('');
        }

        // Load background repeat class
        const repeatClassMap: { [key: string]: string } = {
            'bg-repeat': 'repeat',
            'bg-no-repeat': 'no-repeat',
            'bg-repeat-x': 'repeat-x',
            'bg-repeat-y': 'repeat-y'
        };
        const bgRepeatClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(repeatClassMap).includes(stripped);
        });
        setBgRepeat(bgRepeatClass ? repeatClassMap[stripBreakpointPrefix(bgRepeatClass)] : '');

        // Load background size class
        const sizeClassMap: { [key: string]: string } = {
            'bg-auto': 'auto',
            'bg-cover': 'cover',
            'bg-contain': 'contain'
        };
        const bgSizeClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(sizeClassMap).includes(stripped);
        });
        setBgSize(bgSizeClass ? sizeClassMap[stripBreakpointPrefix(bgSizeClass)] : '');

        // Load background position class
        const positionClassMap: { [key: string]: string } = {
            'bg-left-top': 'top-left',
            'bg-top': 'top',
            'bg-right-top': 'top-right',
            'bg-left': 'left',
            'bg-center': 'center',
            'bg-right': 'right',
            'bg-left-bottom': 'bottom-left',
            'bg-bottom': 'bottom',
            'bg-right-bottom': 'bottom-right'
        };
        const bgPositionClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(positionClassMap).includes(stripped);
        });
        setBgPosition(bgPositionClass ? positionClassMap[stripBreakpointPrefix(bgPositionClass)] : '');

        // Load background clip class
        const clipClassMap: { [key: string]: string } = {
            'bg-clip-border': 'border',
            'bg-clip-padding': 'padding',
            'bg-clip-content': 'content',
            'bg-clip-text': 'text'
        };
        const bgClipClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(clipClassMap).includes(stripped);
        });
        setBgClip(bgClipClass ? clipClassMap[stripBreakpointPrefix(bgClipClass)] : '');

        // Load gradient styles
        loadGradientStyles(selectedData.elementId);
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Apply backdrop blur style
    const applyBackdropStyle = (value?: string, unit?: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const val = value !== undefined ? value : backdropValue;
        const unitVal = unit !== undefined ? unit : backdropUnit;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        const stylesToAdd: string[] = [];
        const simpleClassesToRemove: string[] = [];

        // Remove existing backdrop classes with same breakpoint
        const existingBackdropClass = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith("backdrop-blur-["));
        if (existingBackdropClass) {
            simpleClassesToRemove.push(existingBackdropClass);
        }

        // Add new backdrop blur if value exists
        if (val) {
            stylesToAdd.push(`${prefix}backdrop-blur-[${val}${unitVal}]`);
        }

        if (stylesToAdd.length > 0 || simpleClassesToRemove.length > 0) {
            updateStyles({
                elementId: selectedData.elementId,
                stylesToAdd,
                simpleClassesToRemove: simpleClassesToRemove.length > 0 ? simpleClassesToRemove : undefined
            });
        }
    };

    // Apply background color in real-time
    const applyBackgroundColor = (colorVal?: string) => {
        if (!selectedData?.elementId) return;

        const colorToApply = colorVal || color;
        if (!colorToApply) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const newBgColorClass = `${prefix}bg-[${colorToApply}]`;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find existing bg color, image, and gradient classes
        const existingBgColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
        });
        const existingBgImageClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[url\(.+?\)\]$/);
        });
        const existingGradientClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('bg-gradient-');
        });

        // Get all gradient-related classes
        const gradientRelatedClasses = filteredClasses.filter(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^(from|via|to)-\[/);
        });

        // Use the editor directly to set classes
        const allClasses = getTailwindClasses(selectedData.elementId);
        const updatedClasses = allClasses.filter(c =>
            c !== existingBgColorClass &&
            c !== existingBgImageClass &&
            c !== existingGradientClass &&
            !gradientRelatedClasses.includes(c)
        );
        updatedClasses.push(newBgColorClass);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);
        setImageUrl('');
        setGradientStops([
            { position: '0%', color: '#6366f1' },
            { position: '50%', color: '#0ea5e9' },
            { position: '100%', color: '#10b981' }
        ]);

        console.log(`✅ Background color applied: ${colorToApply}`);
    };

    // Apply background image
    const applyBackgroundImage = (imageUrlVal?: string) => {
        if (!selectedData?.elementId) return;

        const urlToApply = imageUrlVal || imageUrl;
        if (!urlToApply) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const newBgImageClass = `${prefix}bg-[url(${urlToApply})]`;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find existing bg color, image, and gradient classes
        const existingBgColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
        });
        const existingBgImageClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[url\(.+?\)\]$/);
        });
        const existingGradientClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('bg-gradient-');
        });

        // Get all gradient-related classes
        const gradientRelatedClasses = filteredClasses.filter(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^(from|via|to)-\[/);
        });

        // Use the editor directly to set classes
        const allClasses = getTailwindClasses(selectedData.elementId);
        const updatedClasses = allClasses.filter(c =>
            c !== existingBgColorClass &&
            c !== existingBgImageClass &&
            c !== existingGradientClass &&
            !gradientRelatedClasses.includes(c)
        );
        updatedClasses.push(newBgImageClass);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);
        setColor('');
        setGradientStops([
            { position: '0%', color: '#6366f1' },
            { position: '50%', color: '#0ea5e9' },
            { position: '100%', color: '#10b981' }
        ]);

        console.log(`✅ Background image applied: ${urlToApply}`);
    };

    // Remove background image
    const removeBackgroundImage = () => {
        if (!selectedData?.elementId) return;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find existing bg image class
        const existingBgImageClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[url\(.+?\)\]$/);
        });

        if (!existingBgImageClass) return;

        // Remove the image class
        const allClasses = getTailwindClasses(selectedData.elementId);
        const updatedClasses = allClasses.filter(c => c !== existingBgImageClass);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Background image removed`);
    };

    // Apply mask image
    const applyMaskImage = (maskUrlVal?: string) => {
        if (!selectedData?.elementId) return;

        const urlToApply = maskUrlVal || maskUrl;
        if (!urlToApply) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const newMaskClass = `${prefix}mask-[url(${urlToApply})]`;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find existing mask class
        const existingMaskClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^mask-\[url\(.+?\)\]$/);
        });

        // Use the editor directly to set classes
        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c => c !== existingMaskClass);
        updatedClasses.push(newMaskClass);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Mask applied: ${urlToApply}`);
    };

    // Remove mask image
    const removeMaskImage = () => {
        if (!selectedData?.elementId) return;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find existing mask class
        const existingMaskClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^mask-\[url\(.+?\)\]$/);
        });

        if (!existingMaskClass) return;

        // Remove the mask class
        const allClasses = getTailwindClasses(selectedData.elementId);
        const updatedClasses = allClasses.filter(c => c !== existingMaskClass);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);
        setMaskUrl('');

        console.log(`✅ Mask removed`);
    };

    // Apply background repeat class
    const applyBackgroundRepeat = (repeatValue: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Map repeat value to Tailwind class
        const repeatClassMap: { [key: string]: string } = {
            'repeat': 'bg-repeat',
            'no-repeat': 'bg-no-repeat',
            'repeat-x': 'bg-repeat-x',
            'repeat-y': 'bg-repeat-y'
        };

        const newRepeatClass = repeatValue ? `${prefix}${repeatClassMap[repeatValue]}` : '';

        // Find and remove existing repeat class with same breakpoint
        const existingRepeatClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(repeatClassMap).map(k => repeatClassMap[k]).includes(stripped);
        });

        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c => c !== existingRepeatClass);

        if (newRepeatClass) {
            updatedClasses.push(newRepeatClass);
        }

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Background repeat applied: ${repeatValue}`);
    };

    // Apply background size class
    const applyBackgroundSize = (sizeValue: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Map size value to Tailwind class
        const sizeClassMap: { [key: string]: string } = {
            'auto': 'bg-auto',
            'cover': 'bg-cover',
            'contain': 'bg-contain'
        };

        const newSizeClass = sizeValue ? `${prefix}${sizeClassMap[sizeValue]}` : '';

        // Find and remove existing size class with same breakpoint
        const existingSizeClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(sizeClassMap).map(k => sizeClassMap[k]).includes(stripped);
        });

        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c => c !== existingSizeClass);

        if (newSizeClass) {
            updatedClasses.push(newSizeClass);
        }

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Background size applied: ${sizeValue}`);
    };

    // Apply background position class
    const applyBackgroundPosition = (positionValue: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Map position value to Tailwind class
        const positionClassMap: { [key: string]: string } = {
            'top-left': 'bg-left-top',
            'top': 'bg-top',
            'top-right': 'bg-right-top',
            'left': 'bg-left',
            'center': 'bg-center',
            'right': 'bg-right',
            'bottom-left': 'bg-left-bottom',
            'bottom': 'bg-bottom',
            'bottom-right': 'bg-right-bottom'
        };

        const newPositionClass = positionValue ? `${prefix}${positionClassMap[positionValue]}` : '';

        // Find and remove existing position class with same breakpoint
        const existingPositionClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(positionClassMap).map(k => positionClassMap[k]).includes(stripped);
        });

        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c => c !== existingPositionClass);

        if (newPositionClass) {
            updatedClasses.push(newPositionClass);
        }

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Background position applied: ${positionValue}`);
    };

    // Apply background clip class
    const applyBackgroundClip = (clipValue: string) => {
        if (!selectedData?.elementId) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Map clip value to Tailwind class
        const clipClassMap: { [key: string]: string } = {
            'border': 'bg-clip-border',
            'padding': 'bg-clip-padding',
            'content': 'bg-clip-content',
            'text': 'bg-clip-text'
        };

        const newClipClass = clipValue ? `${prefix}${clipClassMap[clipValue]}` : '';

        // Find and remove existing clip class with same breakpoint
        const existingClipClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return Object.keys(clipClassMap).map(k => clipClassMap[k]).includes(stripped);
        });

        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c => c !== existingClipClass);

        if (newClipClass) {
            updatedClasses.push(newClipClass);
        }

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        console.log(`✅ Background clip applied: ${clipValue}`);
    };

    // Get inline gradient style from path and stops
    const getGradientStyle = (path: string, stops: Array<{ position: string; color: string }>) => {
        if (!path || stops.length === 0) return {};

        const pathMap: { [key: string]: string } = {
            'top-left': 'to top left',
            'top': 'to top',
            'top-right': 'to top right',
            'left': 'to left',
            'right': 'to right',
            'bottom-left': 'to bottom left',
            'bottom': 'to bottom',
            'bottom-right': 'to bottom right'
        };

        const direction = pathMap[path] || 'to right';
        const sortedStops = [...stops].sort((a, b) => parseInt(a.position) - parseInt(b.position));
        const colorStops = sortedStops.map(stop => {
            const color = stop.color.startsWith('#') ? stop.color : `#${stop.color}`;
            return `${color} ${stop.position}`;
        }).join(', ');

        return {
            backgroundImage: `linear-gradient(${direction}, ${colorStops})`
        };
    };

    // Map UI gradient path to Tailwind class
    const mapGradientPathToClass = (path: string): string => {
        const pathMap: { [key: string]: string } = {
            'top-left': 'bg-gradient-to-tl',
            'top': 'bg-gradient-to-t',
            'top-right': 'bg-gradient-to-tr',
            'left': 'bg-gradient-to-l',
            'right': 'bg-gradient-to-r',
            'bottom-left': 'bg-gradient-to-bl',
            'bottom': 'bg-gradient-to-b',
            'bottom-right': 'bg-gradient-to-br'
        };
        return pathMap[path] || 'bg-gradient-to-r';
    };

    // Build gradient class string from stops
    const buildGradientClass = (path: string, stops: Array<{ position: string; color: string }>): string => {
        if (stops.length === 0) return '';

        const gradientClass = mapGradientPathToClass(path);
        const colorStops = stops
            .sort((a, b) => parseInt(a.position) - parseInt(b.position))
            .map((stop, index) => {
                const colorHex = stop.color.startsWith('#') ? stop.color : `#${stop.color}`;
                if (index === 0) {
                    return `from-[${colorHex}] from-[${stop.position}]`;
                } else if (index === stops.length - 1) {
                    return `to-[${colorHex}] to-[${stop.position}]`;
                } else {
                    return `via-[${colorHex}] via-[${stop.position}]`;
                }
            })
            .join(' ');

        return `${gradientClass} ${colorStops}`;
    };

    // Apply gradient
    const applyGradient = (path?: string, stops?: Array<{ position: string; color: string }>) => {
        if (!selectedData?.elementId) return;

        const gradPath = path || gradientPath;
        const gradStops = stops || gradientStops;

        if (gradStops.length === 0) return;

        const prefix = getBreakpointPrefix(activeBreakpoint, stateType);
        const gradientClass = buildGradientClass(gradPath, gradStops);
        const fullGradientClasses = gradientClass.split(' ').map(c => `${prefix}${c}`);

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find and remove existing gradient, color, and image classes
        const existingGradientClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('bg-gradient-');
        });
        const existingBgColorClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
        });
        const existingBgImageClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^bg-\[url\(.+?\)\]$/);
        });

        // Get all gradient-related classes (from, via, to with positions)
        const gradientRelatedClasses = filteredClasses.filter(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^(from|via|to)-\[/) || stripped.match(/^(from|via|to)-\[/);
        });

        const allClasses = getTailwindClasses(selectedData.elementId);
        let updatedClasses = allClasses.filter(c =>
            c !== existingGradientClass &&
            c !== existingBgColorClass &&
            c !== existingBgImageClass &&
            !gradientRelatedClasses.includes(c)
        );

        updatedClasses.push(...fullGradientClasses);

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);
        setColor('');
        setImageUrl('');

        console.log(`✅ Gradient applied:`, fullGradientClasses);
    };

    // Update gradient stop
    const updateGradientStop = (index: number, position?: string, color?: string) => {
        const newStops = [...gradientStops];
        if (position !== undefined) {
            newStops[index].position = position;
        }
        if (color !== undefined) {
            newStops[index].color = color;
            setGradientColor(color);
        }
        setGradientStops(newStops);
        applyGradient(gradientPath, newStops);
    };

    // Add gradient stop
    const addGradientStop = () => {
        const lastStop = gradientStops[gradientStops.length - 1];
        const lastPosition = parseInt(lastStop.position);
        const newPosition = Math.min(lastPosition + 25, 100);

        const newStops = [
            ...gradientStops,
            { position: `${newPosition}%`, color: '#0ea5e9' }
        ];
        setGradientStops(newStops);
        setSelectedStopIndex(newStops.length - 1);
        applyGradient(gradientPath, newStops);
    };

    // Remove gradient stop
    const removeGradientStop = (index: number) => {
        if (gradientStops.length <= 2) return; // Minimum 2 stops required

        const newStops = gradientStops.filter((_, i) => i !== index);
        setGradientStops(newStops);
        setSelectedStopIndex(Math.max(0, selectedStopIndex - 1));
        applyGradient(gradientPath, newStops);
    };

    // Clear all gradient styles from element
    const clearGradient = () => {
        if (!selectedData?.elementId) return;

        const classes = getTailwindClasses(selectedData.elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Find all gradient-related classes
        const existingGradientClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('bg-gradient-');
        });

        const gradientRelatedClasses = filteredClasses.filter(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.match(/^(from|via|to)-\[/);
        });

        // Collect all classes to remove
        const classesToRemove: string[] = [];
        if (existingGradientClass) classesToRemove.push(existingGradientClass);
        classesToRemove.push(...gradientRelatedClasses);

        if (classesToRemove.length === 0) return;

        // Update classes
        const allClasses = getTailwindClasses(selectedData.elementId);
        const updatedClasses = allClasses.filter(c => !classesToRemove.includes(c));

        const editor = editorRef.current;
        if (!editor) return;

        const component = editor.getSelected();
        if (!component || component.getId() !== selectedData.elementId) return;

        component.setClass(updatedClasses);

        // Reset gradient state to defaults
        setGradientPath('');
        setGradientStops([
            { position: '0%', color: '#6366f1' },
            { position: '50%', color: '#0ea5e9' },
            { position: '100%', color: '#10b981' }
        ]);
        setSelectedStopIndex(0);
        setGradientPickerOpen(false);

        console.log(`✅ Gradient cleared`);
    };

    // Load gradient styles from element
    const loadGradientStyles = (elementId: string) => {
        const classes = getTailwindClasses(elementId);
        const filteredClasses = filterByBreakpoint(classes);

        // Check if gradient exists
        const gradientClass = filteredClasses.find(c => {
            const stripped = stripBreakpointPrefix(c);
            return stripped.startsWith('bg-gradient-');
        });

        if (!gradientClass) {
            // No gradient found, use defaults
            setGradientPath('');
            setGradientStops([
                { position: '0%', color: '#6366f1' },
                { position: '50%', color: '#0ea5e9' },
                { position: '100%', color: '#10b981' }
            ]);
            setSelectedStopIndex(0);
            return;
        }

        // Extract gradient path
        const stripped = stripBreakpointPrefix(gradientClass);
        const pathMatch = stripped.match(/bg-gradient-to-(t|b|l|r|tl|tr|bl|br)/);
        const pathMap: { [key: string]: string } = {
            't': 'top',
            'b': 'bottom',
            'l': 'left',
            'r': 'right',
            'tl': 'top-left',
            'tr': 'top-right',
            'bl': 'bottom-left',
            'br': 'bottom-right'
        };

        if (pathMatch) {
            const pathValue = pathMatch[1];
            setGradientPath(pathMap[pathValue] || 'to-r');
        }

        // Extract color stops
        const fromMatch = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith('from-['));
        const viaMatches = filteredClasses.filter(c => stripBreakpointPrefix(c).startsWith('via-['));
        const toMatch = filteredClasses.find(c => stripBreakpointPrefix(c).startsWith('to-['));

        const stops: Array<{ position: string; color: string }> = [];

        if (fromMatch) {
            const colorMatch = stripBreakpointPrefix(fromMatch).match(/from-\[(#[0-9A-Fa-f]{3,6})\]/);
            const posMatch = filteredClasses.find(c => stripBreakpointPrefix(c).match(/from-\[\d+%\]/));
            const position = posMatch ? stripBreakpointPrefix(posMatch).match(/from-\[(\d+%)\]/)?.[1] : '0%';
            if (colorMatch) {
                stops.push({ position: position || '0%', color: colorMatch[1] });
            }
        }

        viaMatches.forEach((match, idx) => {
            const colorMatch = stripBreakpointPrefix(match).match(/via-\[(#[0-9A-Fa-f]{3,6})\]/);
            const posMatch = filteredClasses.find(c => stripBreakpointPrefix(c).match(/via-\[\d+%\]/));
            const position = posMatch ? stripBreakpointPrefix(posMatch).match(/via-\[(\d+%)\]/)?.[1] : `${50 + idx * 25}%`;
            if (colorMatch) {
                stops.push({ position: position || `${50 + idx * 25}%`, color: colorMatch[1] });
            }
        });

        if (toMatch) {
            const colorMatch = stripBreakpointPrefix(toMatch).match(/to-\[(#[0-9A-Fa-f]{3,6})\]/);
            const posMatch = filteredClasses.find(c => stripBreakpointPrefix(c).match(/to-\[\d+%\]/));
            const position = posMatch ? stripBreakpointPrefix(posMatch).match(/to-\[(\d+%)\]/)?.[1] : '100%';
            if (colorMatch) {
                stops.push({ position: position || '100%', color: colorMatch[1] });
            }
        }

        if (stops.length > 0) {
            setGradientStops(stops);
            setGradientColor(stops[0].color);
        }
    };

    // Handle asset selection
    const handleAssetSelect = (asset: any) => {
        const selectedImageUrl = asset.s3Url || asset.url;
        if (selectedImageUrl) {
            if (assetSelectionMode === 'mask') {
                setMaskUrl(selectedImageUrl);
                applyMaskImage(selectedImageUrl);
            } else {
                setImageUrl(selectedImageUrl);
                applyBackgroundImage(selectedImageUrl);
            }
            setIsAssetSelectionOpen(false);
        }
    };

    return (
        <div className="px-2 py-1 space-y-2">
            <div className="grid grid-cols-3 pt-1">
                <div onClick={() => setOption("color")} className={`flex justify-center p-1 border-l border-t border-b border-white/15 hover:bg-white/15 duration-300 hover:cursor-pointer ${option === "color" ? "text-purple-400 bg-white/15" : ""}`} ><IoIosColorPalette className="text-[16px]" /></div>
                <div onClick={() => setOption("gradient")} className={`flex justify-center p-1 border-l border-t border-b border-white/15 hover:bg-white/15 duration-300 hover:cursor-pointer ${option === "gradient" ? "text-purple-400 bg-white/15" : ""}`} ><MdOutlineGradient className="text-[16px]" /></div>
                <div onClick={() => setOption("image")} className={`flex justify-center p-1 border border-white/15 hover:bg-white/15 duration-300 hover:cursor-pointer ${option === "image" ? "text-purple-400 bg-white/15" : ""}`} ><FaImage className="text-[16px]" /></div>
            </div>

            {option === "color" && (
                <>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="items-center justify-between">
                            <p className="text-gray-400 mb-2">BackDrop</p>
                            <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setBackdropValue(val);
                                        applyBackdropStyle(val, backdropUnit);
                                    }}
                                    value={backdropValue}
                                    className="outline-none w-[68px]"
                                    type="number"
                                    placeholder="0"
                                />
                                <select
                                    onChange={(e) => {
                                        const unit = e.target.value;
                                        setBackdropUnit(unit);
                                        applyBackdropStyle(backdropValue, unit);
                                    }}
                                    value={backdropUnit}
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

                        <div className="space-y-2">
                            <p className="text-xs">Clip</p>
                            <select
                                value={bgClip}
                                onChange={(e) => {
                                    setBgClip(e.target.value);
                                    applyBackgroundClip(e.target.value);
                                }}
                                className={`w-full mx-auto flex items-center text-white/60 justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                            >
                                <option className="bg-[#18181B]" value="">Select</option>
                                <option value="border" className="bg-[#18181B]">Border</option>
                                <option value="padding" className="bg-[#18181B]">Padding</option>
                                <option value="content" className="bg-[#18181B]">Content</option>
                                <option value="text" className="bg-[#18181B]">Text</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1">
                            <p onClick={() => {
                                setColor('');
                                updateStyles({
                                    elementId: selectedData?.elementId,
                                    stylesToAdd: [],
                                    simpleClassesToRemove: getTailwindClasses(selectedData?.elementId).filter(c => {
                                        const stripped = stripBreakpointPrefix(c);
                                        return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
                                    })
                                });
                            }} className={`${color ? 'text-purple-400 hover:cursor-pointer' : 'text-gray-400'}`}>Background</p>
                            {color && (
                                <IoMdAdd onClick={() => {
                                    setColor('');
                                    updateStyles({
                                        elementId: selectedData?.elementId,
                                        stylesToAdd: [],
                                        simpleClassesToRemove: getTailwindClasses(selectedData?.elementId).filter(c => {
                                            const stripped = stripBreakpointPrefix(c);
                                            return stripped.match(/^bg-\[#[0-9A-Fa-f]{3,6}\]$/);
                                        })
                                    });
                                }} className={`rotate-45 text-lg text-purple-400 hover:cursor-pointer`} />
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            {color && (
                                <div className={`w-4 h-4 rounded border border-white/15`} style={{ backgroundColor: color }}></div>
                            )}
                            <IoMdAdd onClick={() => setBackgroundColorPickerOpen(!backgroundColorPickerOpen)} className={`text-lg border p-0.2 rounded hover:cursor-pointer hover:bg-white/15 duration-300 ${backgroundColorPickerOpen ? 'text-purple-400 border-purple-400/30' : 'tborder-white/15'}`} />
                        </div>
                    </div>

                    {backgroundColorPickerOpen && (
                        <div className="mt-4">
                            <Chrome
                                style={{ backgroundColor: 'black', }}
                                color={color}
                                onChange={(colorObj) => {
                                    const hexColor = colorObj.hex;
                                    setColor(hexColor);
                                    applyBackgroundColor(hexColor);
                                }}
                            />
                        </div>
                    )}
                </>
            )}

            {option === "image" && (
                <div className="text-gray-400 mt-2 space-y-2">
                    <div className="flex gap-4 items-center justify-between">
                        <p className="text-gray-400 mb-1 shrink-0">Image Url</p>
                        <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setImageUrl(val);
                                    if (val) {
                                        applyBackgroundImage(val);
                                    } else {
                                        removeBackgroundImage();
                                    }
                                }}
                                value={imageUrl}
                                className="outline-none flex-1"
                                type="text"
                                placeholder="https://example.com/image.jpg"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">

                        {imageUrl ? (
                            <img src={imageUrl} alt="Background Preview" className="w-14 h-14 rounded object-cover" />
                        ) : (
                            <div className="rounded border border-white/15 w-14 h-14 flex justify-center items-center">
                                <IoMdImage className="text-lg" />
                            </div>
                        )}

                        <div className="space-y-1">
                            <p className="text-xs text-gray-400">Preview</p>
                            <button onClick={() => {
                                setAssetSelectionMode('image');
                                setIsAssetSelectionOpen(true);
                            }} className="border border-white/15 p-1 px-4 rounded">Select image</button>
                        </div>
                        {imageUrl && (
                            <IoMdClose
                                onClick={removeBackgroundImage}
                                className="text-[14px] text-red-400 hover:text-red-500 hover:cursor-pointer duration-200"
                            />
                        )}
                    </div>

                    <div className="flex gap-1 items-center">
                        <p className="text-xs">Mask</p>
                    </div>

                    <div className="flex gap-3">

                        {maskUrl ? (
                            <img src={maskUrl} alt="Mask Preview" className="w-14 h-14 rounded object-cover" />
                        ) : (
                            <div className="rounded border border-white/15 w-14 h-14 flex justify-center items-center">
                                <IoMdImage className="text-lg" />
                            </div>
                        )}

                        <div className="space-y-1">
                            <p className="text-xs text-gray-400">Preview</p>
                            <button onClick={() => {
                                setAssetSelectionMode('mask');
                                setIsAssetSelectionOpen(true);
                            }} className="border border-white/15 p-1 px-4 rounded">Select image</button>
                        </div>
                        {maskUrl && (
                            <IoMdClose
                                onClick={removeMaskImage}
                                className="text-[14px] text-red-400 hover:text-red-500 hover:cursor-pointer duration-200"
                            />
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                            <p className="text-xs">Repeat</p>
                            <select
                                value={bgRepeat}
                                onChange={(e) => {
                                    setBgRepeat(e.target.value);
                                    applyBackgroundRepeat(e.target.value);
                                }}
                                className={`w-full mx-auto flex text-white/60 items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                            >
                                <option className="bg-[#18181B]" value="">Select</option>
                                <option value="repeat" className="bg-[#18181B]">Repeat</option>
                                <option value="no-repeat" className="bg-[#18181B]">No Repeat</option>
                                <option value="repeat-x" className="bg-[#18181B]">Repeat X</option>
                                <option value="repeat-y" className="bg-[#18181B]">Repeat Y</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs">Size</p>
                            <select
                                value={bgSize}
                                onChange={(e) => {
                                    setBgSize(e.target.value);
                                    applyBackgroundSize(e.target.value);
                                }}
                                className={`w-full mx-auto flex items-center text-white/60 justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                            >
                                <option className="bg-[#18181B]" value="">Select</option>
                                <option value="auto" className="bg-[#18181B]">Auto</option>
                                <option value="cover" className="bg-[#18181B]">Cover</option>
                                <option value="contain" className="bg-[#18181B]">Contain</option>
                            </select>
                        </div>

                        <div className="space-y-2 col-span-2">
                            <p className="text-xs">Position</p>
                            <select
                                value={bgPosition}
                                onChange={(e) => {
                                    setBgPosition(e.target.value);
                                    applyBackgroundPosition(e.target.value);
                                }}
                                className={`w-full mx-auto flex items-center text-white/60 justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                            >
                                <option className="bg-[#18181B]" value="">Select</option>
                                <option value="top-left" className="bg-[#18181B]">Top left</option>
                                <option value="top" className="bg-[#18181B]">Top</option>
                                <option value="top-right" className="bg-[#18181B]">Top right</option>
                                <option value="left" className="bg-[#18181B]">Left</option>
                                <option value="center" className="bg-[#18181B]">Center</option>
                                <option value="right" className="bg-[#18181B]">Right</option>
                                <option value="bottom-left" className="bg-[#18181B]">Bottom left</option>
                                <option value="bottom" className="bg-[#18181B]">Bottom</option>
                                <option value="bottom-right" className="bg-[#18181B]">Bottom right</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {option === "gradient" && (
                <>
                    <div className="space-y-2 col-span-2">
                        <div className="flex items-center justify-between">
                            <p className="text-xs">Gradient Path</p>
                            {gradientPath && (
                                <button
                                    onClick={clearGradient}
                                    className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400 hover:bg-red-500/30 duration-200 font-semibold"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <select
                            value={gradientPath}
                            onChange={(e) => {
                                setGradientPath(e.target.value);
                                applyGradient(e.target.value, gradientStops);
                                setColor(''); // Clear background color when gradient is selected
                                setImageUrl(''); // Clear image when gradient is selected
                                setGradientPickerOpen(true);
                            }}
                            className={`w-full mx-auto flex items-center text-white/60 justify-between border bg-black/60 rounded p-1 border-white/15 w-full outline-none text-white`}
                        >
                            <option className="bg-[#18181B]" value="">Select Gradient Path</option>
                            <option value="top-left" className="bg-[#18181B]">To Top Left</option>
                            <option value="top" className="bg-[#18181B]">To Top</option>
                            <option value="top-right" className="bg-[#18181B]">To Top Right</option>
                            <option value="left" className="bg-[#18181B]">To Left</option>
                            <option value="right" className="bg-[#18181B]">To Right</option>
                            <option value="bottom-left" className="bg-[#18181B]">To Bottom Left</option>
                            <option value="bottom" className="bg-[#18181B]">To Bottom</option>
                            <option value="bottom-right" className="bg-[#18181B]">To Bottom Right</option>
                        </select>
                    </div>

                    {gradientPath && (
                        <div className="mt-4 space-y-4">
                            {/* Gradient Preview */}
                            <div
                                className="h-10 rounded w-full border border-white/10"
                                style={getGradientStyle(gradientPath, gradientStops)}
                            />

                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs">Stops</p>
                                <IoMdAdd onClick={addGradientStop} className="text-2xl hover:cursor-pointer hover:bg-white/15 p-1 rounded duration-300" />
                            </div>

                            {/* Gradient Stops */}
                            <div className="space-y-2">
                                {gradientStops.map((stop, idx) => (
                                    <div key={idx} className="grid grid-cols-8 items-center gap-2">
                                        {/* Position Input with % Symbol */}
                                        <div className="col-span-2 flex items-center bg-white/10 p-1.5 rounded">
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={parseInt(stop.position)}
                                                onChange={(e) => {
                                                    const numValue = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                                                    updateGradientStop(idx, `${numValue}%`);
                                                }}
                                                onBlur={(e) => {
                                                    // Ensure valid value on blur
                                                    const numValue = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
                                                    updateGradientStop(idx, `${numValue}%`);
                                                }}
                                                placeholder="0"
                                                className="bg-transparent outline-none text-white text-sm flex-1 w-full"
                                            />
                                            <p className="text-white/60 text-sm ml-1 shrink-0">%</p>
                                        </div>
                                        {/* Color Picker */}
                                        <div
                                            onClick={() => {
                                                setSelectedStopIndex(idx);
                                                setGradientColor(stop.color);
                                                setGradientPickerOpen(!gradientPickerOpen);
                                            }}
                                            className="col-span-5 flex items-center gap-1 bg-white/10 p-1.5 rounded w-full hover:cursor-pointer"
                                        >
                                            <div
                                                className="w-4 h-4 shrink-0 rounded border border-white/15"
                                                style={{ backgroundColor: stop.color.startsWith('#') ? stop.color : `#${stop.color}` }}
                                            />
                                            <input
                                                value={stop.color.startsWith('#') ? stop.color.slice(1) : stop.color}
                                                onChange={(e) => {
                                                    const hexValue = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
                                                    updateGradientStop(idx, undefined, hexValue);
                                                }}
                                                className="bg-transparent outline-none text-white text-sm flex-1"
                                                placeholder="000000"
                                            />
                                        </div>
                                        {/* Remove Button */}
                                        <div className="col-span-1 flex items-center justify-end pr-1">
                                            {gradientStops.length > 2 && (
                                                <FaMinus
                                                    onClick={() => removeGradientStop(idx)}
                                                    className="text-red-400 hover:cursor-pointer hover:text-red-500 duration-300"
                                                />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Color Picker */}
                            {gradientPickerOpen && (
                                <div className="mt-4">
                                    <Chrome
                                        style={{ backgroundColor: 'black' }}
                                        color={gradientColor}
                                        onChange={(colorObj) => {
                                            const hexColor = colorObj.hex;
                                            setGradientColor(hexColor);
                                            updateGradientStop(selectedStopIndex, undefined, hexColor);
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Asset Selection Modal */}
            {isAssetSelectionOpen && (
                <AssetSelection
                    onClose={() => setIsAssetSelectionOpen(false)}
                    onSelect={handleAssetSelect}
                    assetFilter="Image"
                />
            )}
        </div>
    );
}