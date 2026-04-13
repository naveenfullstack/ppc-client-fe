import { useState, useEffect } from "react";
import { useStyleUpdate } from '../../../hook/useStyleUpdate';
import { useSelectedElementStyles } from '../../../hook/useSelectedElementStyles';

export default function Display({ units, selectedData, editorRef }: { units: string[], selectedData: any, editorRef: any }) {
    const [displayValue, setDisplayValue] = useState("block");

    // Use centralized style update hook
    const { styleUpdate } = useStyleUpdate(editorRef);

    // Get current element styles from centralized hook
    const elementStyles = useSelectedElementStyles(
        editorRef,
        selectedData?.elementId,
        selectedData?.elementClasses
    );

    // Populate UI with current display value whenever styles change
    useEffect(() => {
        if (!selectedData?.elementId) {
            setDisplayValue("block");
            return;
        }

        const currentDisplay = elementStyles["display"] || "block";
        setDisplayValue(currentDisplay);
    }, [selectedData?.elementId, elementStyles]);

    // Handle display change and apply style
    const handleDisplayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newValue = e.target.value;
        setDisplayValue(newValue);

        if (selectedData?.elementId) {
            styleUpdate({
                elementId: selectedData.elementId,
                styles: { display: newValue },
                important: false
            });
        }
    };

    return (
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
    );
}