'use client';

import { useEffect, useState } from 'react';

interface ElementAttributes {
    [key: string]: any;
}

export default function Properties({ selectedData, editorRef, activeBreakpoint }: { selectedData: any, editorRef: any, activeBreakpoint?: any }) {
    const [attributes, setAttributes] = useState<ElementAttributes>({});
    const [displayedAttributes, setDisplayedAttributes] = useState<string[]>([]);

    // Load existing attributes from element
    useEffect(() => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const editor = editorRef.current;
        const component = editor.getSelected();
        if (!component) return;

        // Get all attributes from the element
        const attrs = component.getAttributes() || {};

        // Filter out empty/undefined values
        const cleanAttrs: ElementAttributes = {};
        Object.entries(attrs).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                cleanAttrs[key] = value;
            }
        });

        setAttributes(cleanAttrs);

        // Determine which attributes to display
        // Always include 'class', then add other existing attributes
        const keys = Object.keys(cleanAttrs);
        const displayKeys = ['class', ...keys.filter(k => k !== 'class')];
        setDisplayedAttributes(displayKeys);

    }, [selectedData?.elementId, editorRef]);

    // Handle attribute change - update in real-time
    const handleAttributeChange = (attrName: string, value: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const editor = editorRef.current;
        const component = editor.getSelected();
        if (!component) return;

        // Update local state
        const updatedAttributes: ElementAttributes = { ...attributes };

        if (value && value.trim()) {
            // Add or update attribute with value
            updatedAttributes[attrName] = value;
        } else {
            // Remove attribute if value is empty
            delete updatedAttributes[attrName];
        }

        setAttributes(updatedAttributes);

        // Apply changes to the element in real-time
        component.setAttributes(updatedAttributes);
    };

    if (displayedAttributes.length === 0) {
        return (
            <div className="p-2 pt-0 text-white/60 text-xs">
                <p className="text-gray-500">No element selected</p>
            </div>
        );
    }

    return (
        <div className="p-2 pt-0 text-white/60 text-xs space-y-2">
            {displayedAttributes.map((attrName) => (
                <div key={attrName} className="space-y-1">
                    <p className="capitalize">{attrName}</p>
                    <input
                        type={attrName === 'disabled' || attrName === 'readonly' || attrName === 'required' ? 'checkbox' : 'text'}
                        className="bg-black/50 text-white/60 placeholder:text-gray-500 border border-white/15 p-1 w-full rounded outline-none"
                        placeholder={`Enter ${attrName}`}
                        value={attributes[attrName] || ''}
                        onChange={(e) => handleAttributeChange(attrName, e.target.value)}
                    />
                </div>
            ))}
        </div>
    );
}