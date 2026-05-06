'use client';

import { useEffect, useState } from 'react';
import { IoMdImage, IoMdClose } from "react-icons/io";
import AssetSelection from "../assetSelection";

interface ElementAttributes {
    [key: string]: any;
}

export default function Properties({ selectedData, editorRef, activeBreakpoint }: { selectedData: any, editorRef: any, activeBreakpoint?: any }) {
    const [attributes, setAttributes] = useState<ElementAttributes>({});
    const [displayedAttributes, setDisplayedAttributes] = useState<string[]>([]);

    // Image asset selection state
    const [imageUrl, setImageUrl] = useState('');
    const [isAssetSelectionOpen, setIsAssetSelectionOpen] = useState(false);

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

        // For video elements, preserve boolean attributes (which have empty string values)
        if (selectedData?.tagName?.toLowerCase() === 'video') {
            const booleanVideoAttrs = ['controls', 'autoplay', 'loop', 'muted', 'playsinline'];
            booleanVideoAttrs.forEach((attr) => {
                if (attrs.hasOwnProperty(attr)) {
                    cleanAttrs[attr] = '';
                }
            });
        }

        setAttributes(cleanAttrs);

        // Load image/poster src if it's an img element or video poster
        if (selectedData?.tagName?.toLowerCase() === 'img') {
            const srcAttr = attrs.src || '';
            setImageUrl(srcAttr);
        } else if (selectedData?.tagName?.toLowerCase() === 'video') {
            const posterAttr = attrs.poster || '';
            setImageUrl(posterAttr);
        } else {
            setImageUrl('');
        }

        // Determine which attributes to display
        // Always include 'class', then add other existing attributes
        // For video, exclude boolean attributes (they're managed by checkboxes)
        const keys = Object.keys(cleanAttrs);
        const booleanVideoAttrs = ['controls', 'autoplay', 'loop', 'muted', 'playsinline', 'preload'];
        const isVideo = selectedData?.tagName?.toLowerCase() === 'video';
        const filterKeys = isVideo ? keys.filter(k => !booleanVideoAttrs.includes(k)) : keys;
        const displayKeys = ['class', ...filterKeys.filter(k => k !== 'class')];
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

    // Apply image src or video poster attribute
    const applyImageSrc = (srcUrl?: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const urlToApply = srcUrl || imageUrl;
        if (!urlToApply) return;

        const editor = editorRef.current;
        const component = editor.getSelected();
        if (!component) return;

        // Update attributes with new src or poster
        const currentAttrs = component.getAttributes() || {};
        const updatedAttrs = { ...currentAttrs };

        if (selectedData?.tagName?.toLowerCase() === 'img') {
            updatedAttrs.src = urlToApply;
        } else if (selectedData?.tagName?.toLowerCase() === 'video') {
            updatedAttrs.poster = urlToApply;
        }

        component.setAttributes(updatedAttrs);
        setAttributes(updatedAttrs);
        setImageUrl(urlToApply);
    };

    // Handle asset selection for image
    const handleAssetSelect = (asset: any) => {
        const selectedImageUrl = asset.s3Url || asset.url;
        if (!selectedImageUrl) return;

        // Apply immediately to src attribute
        applyImageSrc(selectedImageUrl);
        setIsAssetSelectionOpen(false);
    };

    // Handle anchor tag href and target attributes
    const handleAnchorAttributeChange = (attrName: 'href' | 'target', value: string) => {
        if (!editorRef?.current || !selectedData?.elementId) return;

        const editor = editorRef.current;
        const component = editor.getSelected();
        if (!component) return;

        const currentAttrs = component.getAttributes() || {};
        const updatedAttrs = { ...currentAttrs };

        if (value && value.trim()) {
            updatedAttrs[attrName] = value;
        } else {
            delete updatedAttrs[attrName];
        }

        component.setAttributes(updatedAttrs);
        setAttributes(updatedAttrs);
    };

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

            {selectedData?.tagName?.toLowerCase() === "img" && (
                <div className="space-y-2 border-t border-white/10 pt-2 mt-2">
                    <p className="text-xs font-semibold">Image Source</p>
                    <div className="flex gap-3 items-start">
                        {imageUrl ? (
                            <img src={imageUrl} alt="Image Preview" className="w-14 h-14 rounded object-cover" />
                        ) : (
                            <div className="rounded border border-white/15 w-14 h-14 flex justify-center items-center">
                                <IoMdImage className="text-lg" />
                            </div>
                        )}

                        <div className="flex-1 space-y-2">
                            <button
                                onClick={() => setIsAssetSelectionOpen(true)}
                                className="border border-white/15 p-1 px-3 rounded text-xs hover:border-white/30 transition-colors w-full"
                            >
                                Select from Assets
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {selectedData?.tagName?.toLowerCase() === "video" && (
                <div className="space-y-3 border-t border-white/10 pt-3 mt-3">
                    <p className="text-xs font-semibold">Thumbnail Source</p>
                    <div className="flex gap-3 items-start">
                        {imageUrl ? (
                            <img src={imageUrl} alt="Video Poster" className="w-14 h-14 rounded object-cover" />
                        ) : (
                            <div className="rounded border border-white/15 w-14 h-14 flex justify-center items-center">
                                <IoMdImage className="text-lg" />
                            </div>
                        )}

                        <div className="flex-1 space-y-2">
                            <button
                                onClick={() => setIsAssetSelectionOpen(true)}
                                className="border border-white/15 p-1 px-3 rounded text-xs hover:border-white/30 transition-colors w-full"
                            >
                                Select Poster Image
                            </button>
                        </div>
                    </div>

                    <p className="text-xs font-semibold">Video Source</p>
                    <div className="flex gap-3 items-start">
                        {imageUrl ? (
                            <img src={imageUrl} alt="Video Poster" className="w-14 h-14 rounded object-cover" />
                        ) : (
                            <div className="rounded border border-white/15 w-14 h-14 flex justify-center items-center">
                                <IoMdImage className="text-lg" />
                            </div>
                        )}

                        <div className="flex-1 space-y-2">
                            <button
                                onClick={() => setIsAssetSelectionOpen(true)}
                                className="border border-white/15 p-1 px-3 rounded text-xs hover:border-white/30 transition-colors w-full"
                            >
                                Select Poster Image
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2 border-t border-white/10 pt-2 mt-2">
                        <p className="text-xs font-semibold">Video Controls</p>

                        {['controls', 'autoplay', 'loop', 'muted', 'playsinline'].map((attrName) => (
                            <label key={attrName} className="flex items-center gap-2 cursor-pointer hover:opacity-80">
                                <input
                                    type="checkbox"
                                    checked={attributes.hasOwnProperty(attrName)}
                                    onChange={(e) => {
                                        if (!editorRef?.current || !selectedData?.elementId) return;

                                        const editor = editorRef.current;
                                        const component = editor.getSelected();
                                        if (!component) return;

                                        const currentAttrs = component.getAttributes() || {};
                                        const updatedAttrs = { ...currentAttrs };

                                        if (e.target.checked) {
                                            // Add attribute without value (boolean attribute)
                                            updatedAttrs[attrName] = '';
                                        } else {
                                            // Remove attribute
                                            delete updatedAttrs[attrName];
                                        }

                                        component.setAttributes(updatedAttrs);
                                        setAttributes(updatedAttrs);
                                    }}
                                    className="w-4 h-4 rounded border border-white/30 bg-black/50 cursor-pointer"
                                />
                                <span className="capitalize text-xs">{attrName}</span>
                            </label>
                        ))}

                        <div className="space-y-1 pt-2">
                            <p className="text-xs capitalize">Preload</p>
                            <select
                                value={attributes.preload || 'auto'}
                                onChange={(e) => {
                                    if (!editorRef?.current || !selectedData?.elementId) return;

                                    const editor = editorRef.current;
                                    const component = editor.getSelected();
                                    if (!component) return;

                                    const currentAttrs = component.getAttributes() || {};
                                    const updatedAttrs = { ...currentAttrs };

                                    if (e.target.value && e.target.value !== 'none') {
                                        updatedAttrs.preload = e.target.value;
                                    } else {
                                        delete updatedAttrs.preload;
                                    }

                                    component.setAttributes(updatedAttrs);
                                    setAttributes(updatedAttrs);
                                }}
                                className="bg-black/50 text-white/60 border border-white/15 p-1 w-full rounded outline-none text-xs"
                            >
                                <option value="auto">auto</option>
                                <option value="metadata">metadata</option>
                                <option value="none">none</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {selectedData?.tagName?.toLowerCase() === "a" && (
                <div className="space-y-3 border-t border-white/10 pt-3 mt-3">
                    <p className="text-xs font-semibold">Link Attributes</p>

                    {/* Href Input */}
                    <div className="space-y-1">
                        <label className="text-xs text-white/50">URL (href)</label>
                        <input
                            type="text"
                            value={attributes.href || ''}
                            onChange={(e) => handleAnchorAttributeChange('href', e.target.value)}
                            placeholder="https://example.com"
                            className="bg-black/50 text-white/60 placeholder:text-gray-500 border border-white/15 p-1 mt-1 w-full rounded outline-none text-xs"
                        />
                    </div>

                    {/* Target Input */}
                    <div className="space-y-1">
                        <label className="text-xs text-white/50">Target</label>
                        <select
                            value={attributes.target || ''}
                            onChange={(e) => handleAnchorAttributeChange('target', e.target.value)}
                            className="bg-black/50 text-white/60 border border-white/15 p-1 w-full mt-1 rounded outline-none text-xs"
                        >
                            <option value="">Default (same window)</option>
                            <option value="_blank">New Tab (_blank)</option>
                            <option value="_self">Same Tab (_self)</option>
                            <option value="_parent">Parent Frame (_parent)</option>
                            <option value="_top">Top Frame (_top)</option>
                        </select>
                    </div>
                </div>
            )}

            {isAssetSelectionOpen && (
                <AssetSelection
                    onSelect={handleAssetSelect}
                    onClose={() => setIsAssetSelectionOpen(false)}
                />
            )}
        </div>
    );
}