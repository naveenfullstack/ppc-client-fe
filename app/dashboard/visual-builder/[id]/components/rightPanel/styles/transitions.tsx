import { useState, useEffect } from "react";
import { useTailwindClasses } from '../../../hook/useTailwindClasses';
import { useStates, AVAILABLE_STATES } from '../../../hook/useStates';

export default function Transitions({ units, selectedData, editorRef, activeBreakpoint, stateType }: { units: string[], selectedData: any, editorRef: any, activeBreakpoint?: any, stateType: string }) {
    const { updateStyles, getTailwindClasses } = useTailwindClasses(editorRef);
    const { getBreakpointPrefix, generateFilterRegex, getClassBreakpointPrefix } = useStates();
    const [transition, setTransition] = useState("");
    const [duration, setDuration] = useState("");
    const [timingFunction, setTimingFunction] = useState("");
    const [delay, setDelay] = useState("");
    const [animation, setAnimation] = useState("");
    const [scale, setScale] = useState("");
    const [scaleX, setScaleX] = useState("");
    const [scaleY, setScaleY] = useState("");
    const [rotate, setRotate] = useState("");

    /**
     * Load transition values from element's Tailwind classes
     */
    useEffect(() => {
        if (!selectedData?.elementId) {
            setTransition("");
            setDuration("");
            setTimingFunction("");
            setDelay("");
            setAnimation("");
            setScale("");
            setScaleX("");
            setScaleY("");
            setRotate("");
            return;
        }

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);

        // Filter classes by breakpoint and state prefix
        const filterByBreakpoint = (classesToFilter: string[]): string[] => {
            if (bpPrefix) {
                return classesToFilter.filter(c => c.startsWith(bpPrefix));
            } else {
                const filterRegex = generateFilterRegex(stateType || "state");
                return classesToFilter.filter(c => !filterRegex.test(c));
            }
        };

        const filteredClasses = filterByBreakpoint(classes);

        // Strip breakpoint prefix
        const stripBreakpointPrefix = (className: string): string => {
            if (bpPrefix && className.startsWith(bpPrefix)) {
                return className.substring(bpPrefix.length);
            }
            return className;
        };

        // Extract value from class like "duration-[150ms]" or "duration-150"
        const extractValue = (className: string) => {
            const match = className.match(/\[(.+?)\]$|duration-(\d+)|delay-(\d+)/);
            if (match) {
                return match[1] || match[2] || match[3] || "";
            }
            return "";
        };

        const cleanedClasses = filteredClasses.map(stripBreakpointPrefix);

        // Load transition
        const transitionClass = cleanedClasses.find(c => /^transition($|-|_)/.test(c));
        setTransition(transitionClass ? transitionClass : "");

        // Load duration
        const durationClass = cleanedClasses.find(c => /^duration-/.test(c));
        if (durationClass) {
            const val = durationClass.match(/^duration-(\d+)$/)?.[1] || "";
            setDuration(val);
        } else {
            setDuration("");
        }

        // Load timing function (ease)
        const easeClass = cleanedClasses.find(c => /^ease-/.test(c));
        setTimingFunction(easeClass ? easeClass : "");

        // Load delay
        const delayClass = cleanedClasses.find(c => /^delay-/.test(c));
        if (delayClass) {
            const val = delayClass.match(/^delay-(\d+)$/)?.[1] || "";
            setDelay(val);
        } else {
            setDelay("");
        }

        // Load animation
        const animateClass = cleanedClasses.find(c => /^animate-/.test(c));
        setAnimation(animateClass ? animateClass : "");

        // Load scale
        const scaleClass = cleanedClasses.find(c => /^scale-\[\d+%\]$/.test(c));
        if (scaleClass) {
            const val = scaleClass.match(/^scale-\[(\d+)%\]$/)?.[1] || "";
            setScale(val);
        } else {
            setScale("");
        }

        // Load scale-x
        const scaleXClass = cleanedClasses.find(c => /^scale-x-\[\d+%\]$/.test(c));
        if (scaleXClass) {
            const val = scaleXClass.match(/^scale-x-\[(\d+)%\]$/)?.[1] || "";
            setScaleX(val);
        } else {
            setScaleX("");
        }

        // Load scale-y
        const scaleYClass = cleanedClasses.find(c => /^scale-y-\[\d+%\]$/.test(c));
        if (scaleYClass) {
            const val = scaleYClass.match(/^scale-y-\[(\d+)%\]$/)?.[1] || "";
            setScaleY(val);
        } else {
            setScaleY("");
        }

        // Load rotate
        const rotateClass = cleanedClasses.find(c => /^rotate-\[\d+deg\]$/.test(c));
        if (rotateClass) {
            const val = rotateClass.match(/^rotate-\[(\d+)deg\]$/)?.[1] || "";
            setRotate(val);
        } else {
            setRotate("");
        }
    }, [selectedData?.elementId, getTailwindClasses, activeBreakpoint, stateType]);

    // Helper to detect if a class has a specific state modifier
    const hasStateModifier = (className: string, state: string): boolean => {
        const stateConfig = AVAILABLE_STATES.find(s => s.id === state);
        if (!stateConfig?.prefix) return false;
        // Check if class contains the state prefix (e.g., "hover:" for hover state)
        return new RegExp(`:${stateConfig.prefix.replace(/:$/, '')}:`).test(className) || 
               className.startsWith(stateConfig.prefix.replace(/:$/, '') + ':');
    };

    /**
     * Strip breakpoint and state prefix from class name for display
     * e.g., "max-[769px]:hover:mt-[10px]" -> "mt-[10px]"
     */
    const stripBreakpointPrefix = (className: string): string => {
        const prefix = getClassBreakpointPrefix(className);
        return className.slice(prefix.length);
    };

    // Apply scale class
    const applyScale = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all scale classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a scale class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^scale-\[\d+%\]$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}scale-[${value}%]`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply scale-x class
    const applyScaleX = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all scale-x classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a scale-x class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^scale-x-\[\d+%\]$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}scale-x-[${value}%]`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply scale-y class
    const applyScaleY = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all scale-y classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a scale-y class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^scale-y-\[\d+%\]$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}scale-y-[${value}%]`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply transition class
    const applyTransition = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all transition classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a transition class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^transition($|-|_)/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value !== '') {
            stylesToAdd.push(`${bpPrefix}${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply duration class
    const applyDuration = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all duration classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a duration class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^duration-\d+$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}duration-${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply timing function (ease) class
    const applyTimingFunction = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all ease classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's an ease class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^ease-/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value !== '') {
            stylesToAdd.push(`${bpPrefix}${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply delay class
    const applyDelay = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all delay classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a delay class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^delay-\d+$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}delay-${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply animation class
    const applyAnimation = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all animate classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's an animate class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^animate-/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value !== '') {
            stylesToAdd.push(`${bpPrefix}${value}`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    // Apply rotate class
    const applyRotate = (value: string) => {
        if (!selectedData?.elementId) return;

        const bpPrefix = getBreakpointPrefix(activeBreakpoint, stateType || "state");
        const classes = getTailwindClasses(selectedData.elementId);
        const classesToRemoveActual: string[] = [];
        const currentState = stateType || "state";

        // Collect all rotate classes to remove for current state/breakpoint
        classes.forEach((cls: string) => {
            // Check if class matches current state
            const isCurrentState = hasStateModifier(cls, currentState) === (currentState !== "state");
            
            // Check if class matches current breakpoint
            const classPrefix = getClassBreakpointPrefix(cls);
            const isCurrentBreakpoint = classPrefix === bpPrefix;

            // Check if it's a rotate class
            const cleanedClass = stripBreakpointPrefix(cls);
            if (isCurrentState && isCurrentBreakpoint && /^rotate-\[\d+deg\]$/.test(cleanedClass)) {
                classesToRemoveActual.push(cls);
            }
        });

        const stylesToAdd: string[] = [];
        if (value.trim() !== '') {
            stylesToAdd.push(`${bpPrefix}rotate-[${value}deg]`);
        }

        updateStyles({
            elementId: selectedData.elementId,
            stylesToAdd,
            simpleClassesToRemove: classesToRemoveActual.length > 0 ? classesToRemoveActual : []
        });
    };

    return (
        <>
            <div className="p-2 grid grid-cols-2 gap-2">

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Transition</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={transition}
                            onChange={(e) => {
                                setTransition(e.target.value);
                                applyTransition(e.target.value);
                            }}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="transition" className="bg-[#18181B] text-white">Transition</option>
                            <option value="transition-normal" className="bg-[#18181B] text-white">Transition Normal</option>
                            <option value="transition-discrete" className="bg-[#18181B] text-white">Transition Discrete</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Duration</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={duration}
                            onChange={(e) => {
                                setDuration(e.target.value);
                                applyDuration(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Transition Timing</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={timingFunction}
                            onChange={(e) => {
                                setTimingFunction(e.target.value);
                                applyTimingFunction(e.target.value);
                            }}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="ease-linear" className="bg-[#18181B] text-white">Ease-Linear</option>
                            <option value="ease-in" className="bg-[#18181B] text-white">Ease-In</option>
                            <option value="ease-out" className="bg-[#18181B] text-white">Ease-Out</option>
                            <option value="ease-in-out" className="bg-[#18181B] text-white">Ease-In-Out</option>
                            <option value="ease-initial" className="bg-[#18181B] text-white">Ease Initial</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Transition Delay</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={delay}
                            onChange={(e) => {
                                setDelay(e.target.value);
                                applyDelay(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                    </div>
                </div>

                <div className="space-y-2 col-span-2">
                    <p className="text-xs">Animation</p>
                    <div className="w-full mx-auto flex items-center justify-between border bg-black/60 rounded border-white/15 w-full">
                        <select
                            value={animation}
                            onChange={(e) => {
                                setAnimation(e.target.value);
                                applyAnimation(e.target.value);
                            }}
                            className={`text-xs cursor-pointer p-1 bg-transparent border-0 outline-none w-full text-gray-400 hover:text-white/60`}
                        >
                            <option value="" className="bg-[#18181B] text-white">Select</option>
                            <option value="animate-spin" className="bg-[#18181B] text-white">Spin</option>
                            <option value="animate-ping" className="bg-[#18181B] text-white">Ping</option>
                            <option value="animate-bounce" className="bg-[#18181B] text-white">Bounce</option>
                            <option value="animate-pulse" className="bg-[#18181B] text-white">Pulse</option>
                        </select>
                    </div>
                </div>
            </div>

            <p className="text-xs font-semibold px-2">Scale & Rotate</p>

            <div className="p-2 grid grid-cols-2 gap-2">
                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Scale</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={scale}
                            onChange={(e) => {
                                setScale(e.target.value);
                                applyScale(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <span className="text-xs text-gray-400">%</span>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Scale Horizontal</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={scaleX}
                            onChange={(e) => {
                                setScaleX(e.target.value);
                                applyScaleX(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <span className="text-xs text-gray-400">%</span>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Scale Vertical</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={scaleY}
                            onChange={(e) => {
                                setScaleY(e.target.value);
                                applyScaleY(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <span className="text-xs text-gray-400">%</span>
                    </div>
                </div>

                <div className="space-y-2 col-span-1">
                    <p className="text-xs">Rotate Angle</p>
                    <div className="w-full flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                        <input
                            value={rotate}
                            onChange={(e) => {
                                setRotate(e.target.value);
                                applyRotate(e.target.value);
                            }}
                            className="outline-none w-[68px]"
                            type="number"
                            placeholder="0"
                        />
                        <span className="text-xs text-gray-400">deg</span>
                    </div>
                </div>
            </div>
        </>
    );
}