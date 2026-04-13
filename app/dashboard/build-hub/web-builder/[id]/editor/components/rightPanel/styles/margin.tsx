import { useState, useEffect } from "react";

import { useStyleUpdate } from '../../../hook/useStyleUpdate';
import { useSelectedElementStyles } from '../../../hook/useSelectedElementStyles';
import { VscArrowBoth } from "react-icons/vsc";
import { IoLinkOutline } from "react-icons/io5";

export default function Margin({ units, selectedData, editorRef }: { units: string[], selectedData: any, editorRef: any }) {
    const [paddingUnit, setPaddingUnit] = useState("px");
    const [paddingValue, setPaddingValue] = useState("");
    const [paddingHorizontal, setPaddingHorizontal] = useState(false);
    const [paddingVertical, setPaddingVertical] = useState(false);
    const [allSidesSame, setAllSidesSame] = useState(true);
    const [individualPadding, setIndividualPadding] = useState({
        top: "",
        right: "",
        bottom: "",
        left: ""
    });

    // Use centralized style update hook
    const { styleUpdate } = useStyleUpdate(editorRef);

    // Get current element styles from centralized hook
    const elementStyles = useSelectedElementStyles(
        editorRef,
        selectedData?.elementId,
        selectedData?.elementClasses
    );

    function paddingYToggle() {
        setPaddingVertical((prev) => !prev);
    }

    function paddingXToggle() {
        setPaddingHorizontal((prev) => !prev);
    }

    function toggleallSidesSame() {
        setAllSidesSame((prev) => !prev);
    }

    /**
     * Parse CSS padding value into number and unit
     * Handles: "10px", "1em", "5%" etc.
     */
    const parsePaddingValue = (value: string): { value: string; unit: string } => {
        const match = value.match(/^(\d+(?:\.\d+)?)(.*?)$/);
        if (match) {
            return { value: match[1], unit: match[2] || "px" };
        }
        return { value: "", unit: "px" };
    };

    /**
     * Populate UI with current element styles whenever they change
     * Uses centralized styles from elementStyles hook
     */
    useEffect(() => {
        if (!selectedData?.elementId) {
            setPaddingValue("");
            setPaddingUnit("px");
            setIndividualPadding({ top: "", right: "", bottom: "", left: "" });
            setPaddingVertical(false);
            setPaddingHorizontal(false);
            return;
        }

        // Check for individual margin properties first
        const marginTop = elementStyles["margin-top"];
        const marginRight = elementStyles["margin-right"];
        const marginBottom = elementStyles["margin-bottom"];
        const marginLeft = elementStyles["margin-left"];

        if (marginTop || marginRight || marginBottom || marginLeft) {
            // Extract values
            const topVal = parsePaddingValue(marginTop || "").value;
            const rightVal = parsePaddingValue(marginRight || "").value;
            const bottomVal = parsePaddingValue(marginBottom || "").value;
            const leftVal = parsePaddingValue(marginLeft || "").value;

            // Set toggle states based on whether sides match
            setPaddingVertical(topVal === bottomVal && topVal !== "");
            setPaddingHorizontal(leftVal === rightVal && leftVal !== "");

            // Check if all sides are the same
            if (topVal && rightVal && bottomVal && leftVal && topVal === rightVal && rightVal === bottomVal && bottomVal === leftVal) {
                // All sides have same value - show as full margin
                const { unit } = parsePaddingValue(marginTop);
                setPaddingValue(topVal);
                setPaddingUnit(unit);
                setIndividualPadding({ top: topVal, right: topVal, bottom: topVal, left: topVal });
            } else {
                // Individual margin values exist - populate them
                marginTop && setIndividualPadding((prev) => ({ ...prev, top: parsePaddingValue(marginTop).value }));
                marginRight && setIndividualPadding((prev) => ({ ...prev, right: parsePaddingValue(marginRight).value }));
                marginBottom && setIndividualPadding((prev) => ({ ...prev, bottom: parsePaddingValue(marginBottom).value }));
                marginLeft && setIndividualPadding((prev) => ({ ...prev, left: parsePaddingValue(marginLeft).value }));

                // Extract unit from first available value
                const firstValue = marginTop || marginRight || marginBottom || marginLeft;
                if (firstValue) {
                    const { unit } = parsePaddingValue(firstValue);
                    setPaddingUnit(unit);
                }
            }
        } else if (elementStyles["margin"]) {
            // Full margin value exists
            const marginValue = elementStyles["margin"];
            const parts = marginValue.split(" ").filter((p) => p);

            if (parts.length === 1) {
                // Single value - apply to all sides
                const { value, unit } = parsePaddingValue(parts[0]);
                setPaddingValue(value);
                setPaddingUnit(unit);
                setIndividualPadding({ top: value, right: value, bottom: value, left: value });
                setPaddingVertical(true);
                setPaddingHorizontal(true);
            } else if (parts.length >= 4) {
                // Four values - extract individual
                setPaddingValue("");
                setPaddingUnit("px");
                const top = parsePaddingValue(parts[0]).value;
                const right = parsePaddingValue(parts[1]).value;
                const bottom = parsePaddingValue(parts[2]).value;
                const left = parsePaddingValue(parts[3]).value;
                setIndividualPadding({
                    top,
                    right,
                    bottom,
                    left,
                });
                // Set toggle states based on whether sides match
                setPaddingVertical(top === bottom && top !== "");
                setPaddingHorizontal(left === right && left !== "");
            }
        } else {
            // No margin values found - reset
            setPaddingValue("");
            setPaddingUnit("px");
            setIndividualPadding({ top: "", right: "", bottom: "", left: "" });
            setPaddingVertical(false);
            setPaddingHorizontal(false);
        }
    }, [selectedData?.elementId, elementStyles]);

    // Handle full padding change
    const handleFullPaddingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setPaddingValue(value);
        // Also update all individual sides
        setIndividualPadding({ top: value, right: value, bottom: value, left: value });
    };

    // Apply full margin CSS update
    const applyFullPaddingCSS = () => {
        if (selectedData?.elementId && paddingValue) {
            const paddingVal = `${paddingValue}${paddingUnit}`;
            // Update all individual sides with the same value
            styleUpdate({
                elementId: selectedData.elementId,
                styles: {
                    "margin-top": paddingVal,
                    "margin-right": paddingVal,
                    "margin-bottom": paddingVal,
                    "margin-left": paddingVal
                },
                important: false
            });
        }
    };

    // Handle full padding blur or Enter key
    const handleFullPaddingBlur = () => {
        applyFullPaddingCSS();
    };

    const handleFullPaddingKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            applyFullPaddingCSS();
        }
    };

    // Handle individual padding changes
    const handleIndividualPaddingChange = (side: keyof typeof individualPadding, value: string) => {
        // If allSidesSame is active, update all sides
        if (allSidesSame) {
            setIndividualPadding(prev => ({
                ...prev,
                top: value,
                right: value,
                bottom: value,
                left: value
            }));
        }
        // If vertical is toggled and changing top/bottom, update both
        else if (paddingVertical && (side === "top" || side === "bottom")) {
            setIndividualPadding(prev => ({
                ...prev,
                top: value,
                bottom: value
            }));
        }
        // If horizontal is toggled and changing left/right, update both
        else if (paddingHorizontal && (side === "left" || side === "right")) {
            setIndividualPadding(prev => ({
                ...prev,
                left: value,
                right: value
            }));
        }
        // Normal update
        else {
            setIndividualPadding(prev => ({ ...prev, [side]: value }));
        }
    };

    // Apply individual margin CSS update
    const applyIndividualPaddingCSS = (side: keyof typeof individualPadding, value: string) => {
        if (selectedData?.elementId && value) {
            const paddingVal = `${value}${paddingUnit}`;

            // If allSidesSame is active, update all four sides
            if (allSidesSame) {
                styleUpdate({
                    elementId: selectedData.elementId,
                    styles: {
                        "margin-top": paddingVal,
                        "margin-right": paddingVal,
                        "margin-bottom": paddingVal,
                        "margin-left": paddingVal
                    },
                    important: false
                });
            }
            // If vertical is toggled and updating top/bottom, update both
            else if (paddingVertical && (side === "top" || side === "bottom")) {
                styleUpdate({
                    elementId: selectedData.elementId,
                    styles: {
                        "margin-top": paddingVal,
                        "margin-bottom": paddingVal
                    },
                    important: false
                });
            }
            // If horizontal is toggled and updating left/right, update both
            else if (paddingHorizontal && (side === "left" || side === "right")) {
                styleUpdate({
                    elementId: selectedData.elementId,
                    styles: {
                        "margin-left": paddingVal,
                        "margin-right": paddingVal
                    },
                    important: false
                });
            }
            // Normal single side update
            else {
                styleUpdate({
                    elementId: selectedData.elementId,
                    styles: { [`margin-${side}`]: paddingVal },
                    important: false
                });
            }
        }
    };

    // Handle individual padding blur or Enter key
    const handleIndividualPaddingBlur = (side: keyof typeof individualPadding) => {
        applyIndividualPaddingCSS(side, individualPadding[side]);
    };

    const handleIndividualPaddingKeyDown = (side: keyof typeof individualPadding, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            applyIndividualPaddingCSS(side, individualPadding[side]);
        }
    };

    // Handle unit change for full and individual margin
    const handleUnitChange = (newUnit: string) => {
        setPaddingUnit(newUnit);
        if (selectedData?.elementId && paddingValue) {
            const paddingVal = `${paddingValue}${newUnit}`;
            // Update all individual sides with the new unit
            styleUpdate({
                elementId: selectedData.elementId,
                styles: {
                    "margin-top": paddingVal,
                    "margin-right": paddingVal,
                    "margin-bottom": paddingVal,
                    "margin-left": paddingVal
                },
                important: false
            });
        }
    };

    return (
        <>
            <div className="px-2 mt-2 space-y-2">
                <p className="text-xs font-semibold">Margin</p>

                <div className="bg-[#27272A] py-2 w-full rounded border border-white/15 p-1 space-y-2 relative">
                    <IoLinkOutline onClick={toggleallSidesSame} className={`${allSidesSame && 'text-purple-400'} text-lg hover:text-purple-400 absolute top-2 right-2`} />
                    <div className="space-y-1">
                        <p className="text-center text-xs">Top</p>
                        <div className="max-w-[100px] mx-auto flex items-center justify-between border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => handleIndividualPaddingChange("top", e.target.value)}
                                onBlur={() => handleIndividualPaddingBlur("top")}
                                onKeyDown={(e) => handleIndividualPaddingKeyDown("top", e)}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualPadding.top}
                            />
                            <select
                                onChange={(e) => handleUnitChange(e.target.value)}
                                className="outline-none mt-[-2px] bg-transparent border-0 text-xs text-gray-400 hover:text-white cursor-pointer appearance-none w-12"
                                value={paddingUnit}
                            >
                                {units.map((unit) => (
                                    <option key={unit} value={unit} className="bg-[#18181B] text-white">
                                        {unit}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Right</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => handleIndividualPaddingChange("right", e.target.value)}
                                    onBlur={() => handleIndividualPaddingBlur("right")}
                                    onKeyDown={(e) => handleIndividualPaddingKeyDown("right", e)}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualPadding.right}
                                />
                                <select
                                    onChange={(e) => handleUnitChange(e.target.value)}
                                    className="outline-none w-[20px] mt-[-2px] bg-transparent border-0 text-xs text-gray-400 hover:text-white cursor-pointer appearance-none w-12"
                                    value={paddingUnit}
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
                            <VscArrowBoth onClick={paddingYToggle} className={`${paddingVertical && 'text-purple-400'} text-lg rotate-90 hover:text-purple-400`} />
                            <VscArrowBoth onClick={paddingXToggle} className={`${paddingHorizontal && 'text-purple-400'} text-lg hover:text-purple-400`} />
                        </div>

                        <div className="space-y-1 flex-1">
                            <p className="text-center text-xs">Left</p>
                            <div className="border flex items-center justify-between bg-black/60 rounded p-1 border-white/15 w-full">
                                <input
                                    onChange={(e) => handleIndividualPaddingChange("left", e.target.value)}
                                    onBlur={() => handleIndividualPaddingBlur("left")}
                                    onKeyDown={(e) => handleIndividualPaddingKeyDown("left", e)}
                                    className="outline-none w-[50px]"
                                    type="number"
                                    placeholder="0"
                                    value={individualPadding.left}
                                />
                                <select
                                    onChange={(e) => handleUnitChange(e.target.value)}
                                    className="outline-none w-[20px] mt-[-2px] bg-transparent border-0 text-xs text-gray-400 hover:text-white cursor-pointer appearance-none w-12"
                                    value={paddingUnit}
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

                    <div className="space-y-1">
                        <p className="text-center text-xs">Bottom</p>
                        <div className="max-w-[100px] flex items-center justify-between mx-auto border bg-black/60 rounded p-1 border-white/15 w-full">
                            <input
                                onChange={(e) => handleIndividualPaddingChange("bottom", e.target.value)}
                                onBlur={() => handleIndividualPaddingBlur("bottom")}
                                onKeyDown={(e) => handleIndividualPaddingKeyDown("bottom", e)}
                                className="outline-none w-[68px]"
                                type="number"
                                placeholder="0"
                                value={individualPadding.bottom}
                            />
                            <select
                                onChange={(e) => handleUnitChange(e.target.value)}
                                className="outline-none mt-[-2px] bg-transparent border-0 text-xs text-gray-400 hover:text-white cursor-pointer appearance-none w-12"
                                value={paddingUnit}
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
        </>
    );
}