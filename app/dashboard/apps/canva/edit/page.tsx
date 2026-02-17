'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';

// Types
interface CanvasElement {
    id: string;
    type: 'text' | 'shape' | 'image' | 'icon';
    x: number;
    y: number;
    width: number;
    height: number;
    content?: string;
    color?: string;
    fontSize?: number;
    fontWeight?: string;
    shapeType?: 'rectangle' | 'circle' | 'triangle' | 'line';
    rotation?: number;
    opacity?: number;
    src?: string;
}

type ToolType = 'design' | 'elements' | 'text' | 'uploads' | 'tools' | 'projects' | 'layers';

// Tool sidebar icons
const toolIcons: { id: ToolType; label: string; icon: JSX.Element }[] = [
    {
        id: 'design',
        label: 'Design',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
            </svg>
        ),
    },
    {
        id: 'elements',
        label: 'Elements',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
            </svg>
        ),
    },
    {
        id: 'text',
        label: 'Text',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
        ),
    },
    {
        id: 'uploads',
        label: 'Uploads',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
        ),
    },
    {
        id: 'tools',
        label: 'Tools',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
        ),
    },
    {
        id: 'projects',
        label: 'Projects',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
        ),
    },
    {
        id: 'layers',
        label: 'Layers',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
        ),
    },
];

// Shape elements
const shapeElements = [
    { type: 'rectangle', label: 'Rectangle' },
    { type: 'circle', label: 'Circle' },
    { type: 'triangle', label: 'Triangle' },
    { type: 'line', label: 'Line' },
];

export default function CanvaEditPage() {
    const [activeTool, setActiveTool] = useState<ToolType>('elements');
    const [isPanelOpen, setIsPanelOpen] = useState(true);
    const [elements, setElements] = useState<CanvasElement[]>([]);
    const [selectedElement, setSelectedElement] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(100);
    const [canvasSize] = useState({ width: 800, height: 600 });
    const canvasRef = useRef<HTMLDivElement>(null);

    // Generate unique ID
    const generateId = () => Math.random().toString(36).substr(2, 9);

    // Add element to canvas
    const addElement = (type: CanvasElement['type'], options?: Partial<CanvasElement>) => {
        const newElement: CanvasElement = {
            id: generateId(),
            type,
            x: 100,
            y: 100,
            width: type === 'text' ? 200 : 100,
            height: type === 'text' ? 40 : 100,
            content: type === 'text' ? 'Add your text' : undefined,
            color: type === 'text' ? '#000000' : '#6366f1',
            fontSize: 24,
            fontWeight: 'normal',
            rotation: 0,
            opacity: 100,
            ...options,
        };
        setElements(prev => [...prev, newElement]);
        setSelectedElement(newElement.id);
    };

    // Handle mouse down on element
    const handleMouseDown = (e: React.MouseEvent, elementId: string) => {
        e.stopPropagation();
        const element = elements.find(el => el.id === elementId);
        if (!element) return;

        setSelectedElement(elementId);
        setIsDragging(true);

        const rect = (e.target as HTMLElement).getBoundingClientRect();
        setDragOffset({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    };

    // Handle mouse move on canvas
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (!isDragging || !selectedElement || !canvasRef.current) return;

        const canvasRect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - canvasRect.left - dragOffset.x;
        const y = e.clientY - canvasRect.top - dragOffset.y;

        setElements(prev =>
            prev.map(el =>
                el.id === selectedElement
                    ? { ...el, x: Math.max(0, x), y: Math.max(0, y) }
                    : el
            )
        );
    }, [isDragging, selectedElement, dragOffset]);

    // Handle mouse up
    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Delete selected element
    const deleteElement = () => {
        if (selectedElement) {
            setElements(prev => prev.filter(el => el.id !== selectedElement));
            setSelectedElement(null);
        }
    };

    // Duplicate selected element
    const duplicateElement = () => {
        const element = elements.find(el => el.id === selectedElement);
        if (element) {
            const newElement = {
                ...element,
                id: generateId(),
                x: element.x + 20,
                y: element.y + 20,
            };
            setElements(prev => [...prev, newElement]);
            setSelectedElement(newElement.id);
        }
    };

    // Update element property
    const updateElement = (property: keyof CanvasElement, value: string | number) => {
        if (!selectedElement) return;
        setElements(prev =>
            prev.map(el =>
                el.id === selectedElement ? { ...el, [property]: value } : el
            )
        );
    };

    // Get selected element
    const getSelectedElement = () => elements.find(el => el.id === selectedElement);

    // Render element on canvas
    const renderElement = (element: CanvasElement) => {
        const isSelected = selectedElement === element.id;
        const baseStyles: React.CSSProperties = {
            position: 'absolute',
            left: element.x,
            top: element.y,
            width: element.width,
            height: element.height,
            cursor: isDragging && isSelected ? 'grabbing' : 'grab',
            opacity: (element.opacity || 100) / 100,
            transform: `rotate(${element.rotation || 0}deg)`,
        };

        const selectionStyles: React.CSSProperties = isSelected ? {
            outline: '2px solid #6366f1',
            outlineOffset: '2px',
        } : {};

        switch (element.type) {
            case 'text':
                return (
                    <div
                        key={element.id}
                        style={{ ...baseStyles, ...selectionStyles }}
                        className="select-none flex items-center justify-center"
                        onMouseDown={(e) => handleMouseDown(e, element.id)}
                    >
                        <span
                            style={{
                                fontSize: element.fontSize,
                                fontWeight: element.fontWeight,
                                color: element.color,
                            }}
                        >
                            {element.content}
                        </span>
                        {isSelected && <ResizeHandles />}
                    </div>
                );
            case 'shape':
                return (
                    <div
                        key={element.id}
                        style={{ ...baseStyles, ...selectionStyles }}
                        className="select-none"
                        onMouseDown={(e) => handleMouseDown(e, element.id)}
                    >
                        {element.shapeType === 'rectangle' && (
                            <div className="w-full h-full" style={{ backgroundColor: element.color }} />
                        )}
                        {element.shapeType === 'circle' && (
                            <div className="w-full h-full rounded-full" style={{ backgroundColor: element.color }} />
                        )}
                        {element.shapeType === 'triangle' && (
                            <div
                                className="w-full h-full"
                                style={{
                                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                                    backgroundColor: element.color,
                                }}
                            />
                        )}
                        {element.shapeType === 'line' && (
                            <div className="w-full h-1 absolute top-1/2 -translate-y-1/2" style={{ backgroundColor: element.color }} />
                        )}
                        {isSelected && <ResizeHandles />}
                    </div>
                );
            case 'image':
                return (
                    <div
                        key={element.id}
                        style={{ ...baseStyles, ...selectionStyles }}
                        className="select-none bg-gray-200 flex items-center justify-center"
                        onMouseDown={(e) => handleMouseDown(e, element.id)}
                    >
                        {element.src ? (
                            <img src={element.src} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        )}
                        {isSelected && <ResizeHandles />}
                    </div>
                );
            default:
                return null;
        }
    };

    // Resize handles component
    const ResizeHandles = () => (
        <>
            <div className="absolute -top-1 -left-1 w-2 h-2 bg-white border border-primary rounded-full cursor-nw-resize" />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-white border border-primary rounded-full cursor-ne-resize" />
            <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-white border border-primary rounded-full cursor-sw-resize" />
            <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-white border border-primary rounded-full cursor-se-resize" />
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white border border-primary rounded-full cursor-n-resize" />
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white border border-primary rounded-full cursor-s-resize" />
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-white border border-primary rounded-full cursor-w-resize" />
            <div className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 bg-white border border-primary rounded-full cursor-e-resize" />
        </>
    );

    const selectedEl = getSelectedElement();
    const isTextSelected = selectedEl?.type === 'text';

    return (
        <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
            {/* Top Header Bar */}
            <header className="h-12 bg-white border-b border-gray-200 flex items-center px-3 flex-shrink-0">
                {/* Left side - minimal controls */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <Link href="/dashboard/apps/canva" className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </Link>
                    <div className="h-5 w-px bg-gray-200" />
                    <button className="px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded">
                        File
                    </button>
                    <button className="px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                        Editing
                    </button>
                    <div className="h-5 w-px bg-gray-200" />
                    {/* Undo/Redo */}
                    <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                        </svg>
                    </button>
                    <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
                        </svg>
                    </button>
                </div>

                {/* Center - Text Formatting Toolbar (shows when text element selected) */}
                {isTextSelected ? (
                    <div className="flex-1 flex items-center justify-center gap-1 px-4">
                        {/* Edit text button */}
                        <button className="flex items-center gap-1 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 rounded border border-gray-200">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit
                        </button>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Font Family */}
                        <select
                            className="px-2 py-1 text-xs text-gray-700 bg-white border border-gray-200 rounded hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-primary min-w-[90px]"
                            defaultValue="Rubik"
                        >
                            <option value="Rubik">Rubik</option>
                            <option value="Arial">Arial</option>
                            <option value="Helvetica">Helvetica</option>
                            <option value="Times New Roman">Times New Roman</option>
                            <option value="Georgia">Georgia</option>
                            <option value="Verdana">Verdana</option>
                            <option value="Roboto">Roboto</option>
                            <option value="Open Sans">Open Sans</option>
                            <option value="Montserrat">Montserrat</option>
                        </select>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Font Size Controls */}
                        <div className="flex items-center border border-gray-200 rounded">
                            <button
                                onClick={() => updateElement('fontSize', Math.max(8, (selectedEl?.fontSize || 24) - 1))}
                                className="px-1.5 py-1 text-gray-500 hover:bg-gray-100"
                            >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                </svg>
                            </button>
                            <input
                                type="number"
                                value={selectedEl?.fontSize || 24}
                                onChange={(e) => updateElement('fontSize', parseInt(e.target.value) || 24)}
                                className="w-8 text-center text-xs py-1 border-x border-gray-200 focus:outline-none text-gray-700"
                            />
                            <button
                                onClick={() => updateElement('fontSize', Math.min(200, (selectedEl?.fontSize || 24) + 1))}
                                className="px-1.5 py-1 text-gray-500 hover:bg-gray-100"
                            >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                            </button>
                        </div>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Text Color */}
                        <div className="relative">
                            <input
                                type="color"
                                value={selectedEl?.color || '#000000'}
                                onChange={(e) => updateElement('color', e.target.value)}
                                className="w-6 h-6 cursor-pointer opacity-0 absolute inset-0"
                            />
                            <button className="flex flex-col items-center justify-center w-7 h-7 hover:bg-gray-100 rounded">
                                <span className="text-sm font-bold" style={{ color: selectedEl?.color || '#000000' }}>A</span>
                                <div className="w-4 h-1 rounded-full" style={{ backgroundColor: selectedEl?.color || '#000000' }} />
                            </button>
                        </div>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Bold */}
                        <button
                            onClick={() => updateElement('fontWeight', selectedEl?.fontWeight === 'bold' ? 'normal' : 'bold')}
                            className={`w-7 h-7 flex items-center justify-center rounded text-sm font-bold ${selectedEl?.fontWeight === 'bold' ? 'bg-gray-200 text-gray-900' : 'text-gray-600 hover:bg-gray-100'}`}
                            title="Bold"
                        >
                            B
                        </button>

                        {/* Italic */}
                        <button
                            className="w-7 h-7 flex items-center justify-center rounded text-sm italic text-gray-600 hover:bg-gray-100"
                            title="Italic"
                        >
                            I
                        </button>

                        {/* Underline */}
                        <button
                            className="w-7 h-7 flex items-center justify-center rounded text-sm underline text-gray-600 hover:bg-gray-100"
                            title="Underline"
                        >
                            U
                        </button>

                        {/* Strikethrough */}
                        <button
                            className="w-7 h-7 flex items-center justify-center rounded text-sm line-through text-gray-600 hover:bg-gray-100"
                            title="Strikethrough"
                        >
                            S
                        </button>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Text Case */}
                        <button
                            className="w-7 h-7 flex items-center justify-center rounded text-xs text-gray-600 hover:bg-gray-100"
                            title="Text case"
                        >
                            aA
                        </button>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Alignment */}
                        <button className="w-7 h-7 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100" title="Align left">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10M4 18h16" />
                            </svg>
                        </button>

                        {/* List - Bullet */}
                        <button className="w-7 h-7 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100" title="Bullet list">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                            </svg>
                        </button>

                        {/* Letter Spacing */}
                        <button className="w-7 h-7 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100" title="Letter spacing">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8M8 12h8m-8 5h8M4 7v10m16-10v10" />
                            </svg>
                        </button>

                        {/* Effects */}
                        <button className="w-7 h-7 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100" title="Effects">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                            </svg>
                        </button>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* Animate */}
                        <button className="px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1" title="Animate">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Animate
                        </button>

                        {/* Position */}
                        <button className="px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1" title="Position">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                            </svg>
                            Position
                        </button>
                        <div className="w-px h-5 bg-gray-200 mx-1" />

                        {/* More Options */}
                        <button className="w-7 h-7 flex items-center justify-center rounded text-gray-600 hover:bg-gray-100" title="More options">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                        </button>
                    </div>
                ) : (
                    /* Center - Document name (default) */
                    <div className="flex-1 flex items-center justify-center">
                        <input
                            type="text"
                            defaultValue="Untitled Design"
                            className="text-xs font-medium text-gray-700 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-primary rounded px-2 py-1 text-center"
                        />
                    </div>
                )}

                {/* Right side */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <button className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg">
                        Preview
                    </button>
                    <button className="px-3 py-1.5 text-xs font-medium text-white bg-primary hover:opacity-90 rounded-lg flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                        Share
                    </button>
                    <button className="px-3 py-1.5 text-xs font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        Download
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <div className="flex-1 flex overflow-hidden">
                {/* Left Tool Sidebar */}
                <div className="w-14 bg-white border-r border-gray-200 flex flex-col items-center py-2 gap-1 flex-shrink-0">
                    {toolIcons.map((tool) => (
                        <button
                            key={tool.id}
                            onClick={() => {
                                setActiveTool(tool.id);
                                setIsPanelOpen(true);
                            }}
                            className={`w-10 h-10 flex flex-col items-center justify-center rounded-lg transition-colors ${activeTool === tool.id
                                    ? 'bg-primary/10 text-primary'
                                    : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                                }`}
                            title={tool.label}
                        >
                            {tool.icon}
                            <span className="text-[9px] mt-0.5">{tool.label}</span>
                        </button>
                    ))}
                </div>

                {/* Tool Panel */}
                {isPanelOpen && (
                    <div className="w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
                        {/* Panel Header */}
                        <div className="h-10 px-3 flex items-center justify-between border-b border-gray-100">
                            <h3 className="text-xs font-semibold text-gray-700 capitalize">{activeTool}</h3>
                            <button
                                onClick={() => setIsPanelOpen(false)}
                                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Panel Content */}
                        <div className="flex-1 overflow-y-auto p-3">
                            {/* Elements Panel */}
                            {activeTool === 'elements' && (
                                <div className="space-y-4">
                                    {/* Search */}
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Search elements..."
                                            className="w-full text-xs pl-8 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                                        />
                                        <svg className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>

                                    {/* Shapes */}
                                    <div>
                                        <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-2">Shapes</h4>
                                        <div className="grid grid-cols-4 gap-2">
                                            {shapeElements.map((shape) => (
                                                <button
                                                    key={shape.type}
                                                    onClick={() => addElement('shape', { shapeType: shape.type as 'rectangle' | 'circle' | 'triangle' | 'line' })}
                                                    className="aspect-square bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors"
                                                    title={shape.label}
                                                >
                                                    {shape.type === 'rectangle' && (
                                                        <div className="w-6 h-5 bg-gray-500 rounded-sm" />
                                                    )}
                                                    {shape.type === 'circle' && (
                                                        <div className="w-6 h-6 bg-gray-500 rounded-full" />
                                                    )}
                                                    {shape.type === 'triangle' && (
                                                        <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-b-[18px] border-l-transparent border-r-transparent border-b-gray-500" />
                                                    )}
                                                    {shape.type === 'line' && (
                                                        <div className="w-6 h-0.5 bg-gray-500" />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Graphics */}
                                    <div>
                                        <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-2">Graphics</h4>
                                        <div className="grid grid-cols-3 gap-2">
                                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                                <button
                                                    key={i}
                                                    onClick={() => addElement('image')}
                                                    className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 hover:from-gray-200 hover:to-gray-300 rounded-lg flex items-center justify-center transition-colors"
                                                >
                                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                    </svg>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Text Panel */}
                            {activeTool === 'text' && (
                                <div className="space-y-3">
                                    <button
                                        onClick={() => addElement('text', { content: 'Add a heading', fontSize: 32, fontWeight: 'bold' })}
                                        className="w-full px-3 py-2.5 text-left bg-primary text-white rounded-lg hover:opacity-90 text-xs font-medium"
                                    >
                                        Add a text box
                                    </button>
                                    <button
                                        onClick={() => addElement('text', { content: 'Magic text suggestion', fontSize: 20 })}
                                        className="w-full px-3 py-2.5 text-left bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-xs font-medium text-gray-700 flex items-center gap-2"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                                        </svg>
                                        Magic Write
                                    </button>

                                    <div className="pt-2">
                                        <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-2">Default text styles</h4>
                                        <div className="space-y-2">
                                            <button
                                                onClick={() => addElement('text', { content: 'Add a heading', fontSize: 36, fontWeight: 'bold' })}
                                                className="w-full px-3 py-3 text-left bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                                            >
                                                <span className="text-xl font-bold text-gray-800">Add a heading</span>
                                            </button>
                                            <button
                                                onClick={() => addElement('text', { content: 'Add a subheading', fontSize: 24, fontWeight: '500' })}
                                                className="w-full px-3 py-2.5 text-left bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                                            >
                                                <span className="text-base font-medium text-gray-700">Add a subheading</span>
                                            </button>
                                            <button
                                                onClick={() => addElement('text', { content: 'Add a little bit of body text', fontSize: 14 })}
                                                className="w-full px-3 py-2 text-left bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                                            >
                                                <span className="text-xs text-gray-600">Add a little bit of body text</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Uploads Panel */}
                            {activeTool === 'uploads' && (
                                <div className="space-y-3">
                                    <button className="w-full px-3 py-2.5 bg-primary text-white rounded-lg hover:opacity-90 text-xs font-medium flex items-center justify-center gap-2">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                        </svg>
                                        Upload files
                                    </button>
                                    <button className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-xs font-medium text-gray-700">
                                        Record yourself
                                    </button>

                                    <div className="pt-2">
                                        <div className="flex items-center gap-2 mb-2">
                                            <button className="text-[10px] font-semibold text-primary border-b-2 border-primary pb-0.5">Images</button>
                                            <button className="text-[10px] font-medium text-gray-500 hover:text-gray-700 pb-0.5">Videos</button>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                                <div
                                                    key={i}
                                                    className="aspect-square bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-primary"
                                                    onClick={() => addElement('image')}
                                                >
                                                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Tools Panel */}
                            {activeTool === 'tools' && (
                                <div className="grid grid-cols-2 gap-2">
                                    {['Select', 'Draw', 'Eraser', 'Hand', 'Zoom', 'Comment'].map((tool) => (
                                        <button
                                            key={tool}
                                            className="px-3 py-2.5 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-xs font-medium text-gray-700"
                                        >
                                            {tool}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Design Panel */}
                            {activeTool === 'design' && (
                                <div className="space-y-4">
                                    <div>
                                        <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-2">Canvas Size</h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div>
                                                <label className="text-[10px] text-gray-500 block mb-1">Width</label>
                                                <input type="number" defaultValue={800} className="w-full text-xs text-gray-900 px-2 py-1.5 border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary" />
                                            </div>
                                            <div>
                                                <label className="text-[10px] text-gray-500 block mb-1">Height</label>
                                                <input type="number" defaultValue={600} className="w-full text-xs text-gray-900 px-2 py-1.5 border border-gray-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-primary" />
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="text-[10px] font-semibold text-gray-500 uppercase mb-2">Background</h4>
                                        <div className="flex gap-2">
                                            <input type="color" defaultValue="#ffffff" className="w-8 h-8 rounded cursor-pointer border border-gray-200" />
                                            <button className="flex-1 text-xs text-gray-700 py-1.5 border border-gray-200 rounded hover:bg-gray-50">Transparent</button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Projects Panel */}
                            {activeTool === 'projects' && (
                                <div className="text-center py-8">
                                    <svg className="w-10 h-10 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                    </svg>
                                    <p className="text-xs text-gray-500">Your saved projects will appear here</p>
                                </div>
                            )}

                            {/* Layers Panel */}
                            {activeTool === 'layers' && (
                                <div className="space-y-1">
                                    {elements.length === 0 ? (
                                        <p className="text-xs text-gray-500 text-center py-4">No layers yet</p>
                                    ) : (
                                        elements.map((el, index) => (
                                            <button
                                                key={el.id}
                                                onClick={() => setSelectedElement(el.id)}
                                                className={`w-full px-2 py-1.5 text-left text-xs rounded flex items-center gap-2 ${selectedElement === el.id ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'
                                                    }`}
                                            >
                                                <span className="text-[10px] text-gray-400">{elements.length - index}</span>
                                                <span className="capitalize">{el.type}</span>
                                                {el.type === 'text' && (
                                                    <span className="text-gray-400 truncate flex-1">{el.content}</span>
                                                )}
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Canvas Area */}
                <div
                    className="flex-1 bg-gray-200 overflow-auto flex items-center justify-center p-8"
                    onClick={() => setSelectedElement(null)}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    <div
                        ref={canvasRef}
                        className="bg-white shadow-lg relative"
                        style={{
                            width: canvasSize.width * (zoom / 100),
                            height: canvasSize.height * (zoom / 100),
                            minWidth: canvasSize.width * (zoom / 100),
                            minHeight: canvasSize.height * (zoom / 100),
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {elements.map(renderElement)}

                        {/* Floating Toolbar - Shows above selected element */}
                        {selectedElement && getSelectedElement() && (
                            <div
                                className="absolute z-50 flex items-center gap-1 bg-white rounded-lg shadow-lg border border-gray-200 px-2 py-1.5"
                                style={{
                                    left: getSelectedElement()!.x + (getSelectedElement()!.width / 2),
                                    top: getSelectedElement()!.y - 45,
                                    transform: 'translateX(-50%)',
                                }}
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                {/* Edit */}
                                <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" title="Edit">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                </button>
                                {/* Refresh/Regenerate */}
                                <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" title="Regenerate">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                </button>
                                {/* Lock */}
                                <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" title="Lock">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </button>
                                {/* Duplicate */}
                                <button
                                    onClick={duplicateElement}
                                    className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
                                    title="Duplicate"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                </button>
                                {/* Delete */}
                                <button
                                    onClick={deleteElement}
                                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                                    title="Delete"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                                <div className="w-px h-4 bg-gray-200" />
                                {/* More options */}
                                <button className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" title="More options">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
                                    </svg>
                                </button>
                            </div>
                        )}

                        {/* Empty state */}
                        {elements.length === 0 && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                                <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <p className="text-sm">Click on elements to add to canvas</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Properties Panel - Could be expanded */}
            </div>

            {/* Bottom Bar */}
            <footer className="h-8 bg-white border-t border-gray-200 flex items-center justify-between px-3 text-xs text-gray-500 flex-shrink-0">
                <div className="flex items-center gap-3">
                    <span>Page 1 / 1</span>
                    <button className="hover:text-gray-700">+ Add page</button>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setZoom(Math.max(25, zoom - 25))}
                        className="p-1 hover:bg-gray-100 rounded"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                        </svg>
                    </button>
                    <span className="w-12 text-center">{zoom}%</span>
                    <button
                        onClick={() => setZoom(Math.min(200, zoom + 25))}
                        className="p-1 hover:bg-gray-100 rounded"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </button>
                </div>
            </footer>
        </div>
    );
}