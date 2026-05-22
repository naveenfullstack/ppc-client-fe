"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { useToast } from "@/shared/components/alerts";
import { FiPlus, FiTrash2, FiChevronDown, FiChevronRight, FiChevronLeft, FiSave, FiX, FiArrowLeft } from "react-icons/fi";
import { IoMdMenu } from "react-icons/io";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { apiClient, API_ENDPOINTS } from '@/shared/config/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';
import { useCollection } from '@/shared/hooks/apps/cms/useCollection';
import { useCollections } from '@/shared/hooks/apps/cms/useCollections';

type FieldType = "string" | "number" | "boolean" | "date" | "email" | "array" | "object" | "image" |
    "binary" | "code" | "decimal128" | "double" | "int32" | "int64" | "maxkey" | "minkey" |
    "null" | "objectid" | "bsonregexp" | "bsonsymbol" | "timestamp" | "undefined";

interface SchemaField {
    id: string;
    name: string;
    type: FieldType;
    required: boolean;
    isUnique?: boolean;
    validationId?: string;
    children?: SchemaField[];
    collapsed?: boolean;
}

function SortableFieldItem({
    field,
    level,
    render,
    children,
}: {
    field: SchemaField;
    level: number;
    render?: (listeners: any, attributes: any, setNodeRef: any, isDragging: boolean, style: React.CSSProperties) => React.ReactNode;
    children?: React.ReactNode;
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: field.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    if (render) {
        return (
            <div ref={setNodeRef} style={style} {...attributes}>
                {render(listeners, attributes, setNodeRef, isDragging, style)}
            </div>
        );
    }

    return (
        <div ref={setNodeRef} style={style} {...attributes}>
            {children}
        </div>
    );
}

function CreateCollectionContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const editCollectionId = searchParams.get('edit');
    const isEditMode = !!editCollectionId;
    const queryClient = useQueryClient();
    const toast = useToast();

    const [mounted, setMounted] = useState(false);
    const [collectionName, setCollectionName] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState<string[]>([]);
    const [currentTag, setCurrentTag] = useState("");
    const [sendEmail, setSendEmail] = useState(false);
    const [receiveEmail, setReceiveEmail] = useState("");
    const [fields, setFields] = useState<SchemaField[]>([]);
    const [originalFieldIds, setOriginalFieldIds] = useState<Set<string>>(new Set());
    const [jsonInput, setJsonInput] = useState("");
    const [showJsonInput, setShowJsonInput] = useState(false);
    const [hasBackup, setHasBackup] = useState(false);
    const [collectionSearch, setCollectionSearch] = useState("");
    const [showCollectionDropdown, setShowCollectionDropdown] = useState<string | null>(null);
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        onConfirm?: () => void;
    }>({
        isOpen: false,
        title: '',
        message: ''
    });

    // Initialize workspaceId from cookie immediately
    const getInitialWorkspaceId = () => {
        if (typeof window === 'undefined') return '';
        const savedWorkspace = Cookies.get('pepcut_selected_workspace');
        if (savedWorkspace) {
            try {
                const workspaceData = JSON.parse(savedWorkspace);
                return workspaceData.workspaceId || '';
            } catch (e) {
                console.error('Failed to parse workspace data:', e);
                return '';
            }
        }
        return '';
    };

    const [workspaceId, setWorkspaceId] = useState<string>(getInitialWorkspaceId());

    // Fetch existing collection if in edit mode
    const { data: collectionData, isLoading: isLoadingCollection } = useCollection(
        editCollectionId || '',
        { enabled: isEditMode }
    );

    // Fetch all collections for validation dropdown
    const { data: collectionsData, isLoading: isLoadingCollections, error: collectionsError } = useCollections(workspaceId);
    const availableCollections = collectionsData?.collections || [];

    const generateId = () => `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Set mounted state
    useEffect(() => {
        setMounted(true);
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (showCollectionDropdown) {
                const target = event.target as HTMLElement;
                if (!target.closest('.collection-dropdown-container')) {
                    setShowCollectionDropdown(null);
                    setCollectionSearch('');
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showCollectionDropdown]);

    const showConfirm = (title: string, message: string, onConfirm: () => void) => {
        setConfirmModal({ isOpen: true, title, message, onConfirm });
    };

    const handleConfirmModalConfirm = () => {
        if (confirmModal.onConfirm) {
            confirmModal.onConfirm();
        }
        setConfirmModal({ isOpen: false, title: '', message: '' });
    };

    const handleConfirmModalCancel = () => {
        setConfirmModal({ isOpen: false, title: '', message: '' });
    };

    // Convert backend schema to SchemaField[]
    const backendSchemaToFields = (schema: any): SchemaField[] => {
        const fields: SchemaField[] = [];

        Object.entries(schema).forEach(([key, value]: [string, any]) => {
            const field: SchemaField = {
                id: generateId(),
                name: key,
                type: value.type,
                required: value.required === true, // Explicitly check for true
                isUnique: value.isUnique === true,
            };

            // Add validationId if present
            if (value.validationId) {
                field.validationId = value.validationId;
            }

            if (value.isArray && value.fields) {
                field.type = 'array';
                field.children = backendSchemaToFields(value.fields);
            } else if (value.fields) {
                field.type = 'object';
                field.children = backendSchemaToFields(value.fields);
            }

            fields.push(field);
        });

        return fields;
    };

    // Load existing collection data in edit mode
    useEffect(() => {
        if (isEditMode && collectionData?.collection) {
            const collection = collectionData.collection;

            // Always reload to ensure fresh data after updates
            setCollectionName(collection.name);
            setDescription(collection.description || '');
            setTags(collection.tags || []);
            setSendEmail(collection.sendEmail || false);
            setReceiveEmail(collection.receiveEmail || '');

            // Convert backend schema to SchemaField[]
            const convertedFields = backendSchemaToFields(collection.schema);
            setFields(convertedFields);

            // Store original field IDs to prevent editing/deleting
            const originalIds = new Set<string>();
            const collectIds = (fieldList: SchemaField[]) => {
                fieldList.forEach(field => {
                    originalIds.add(field.id);
                    if (field.children) {
                        collectIds(field.children);
                    }
                });
            };
            collectIds(convertedFields);
            setOriginalFieldIds(originalIds);
        }
    }, [isEditMode, collectionData]);

    // Load backup status from localStorage on mount
    useEffect(() => {
        const backup = localStorage.getItem('cms_schema_backup');
        setHasBackup(!!backup);
    }, []);

    // Save schema to localStorage whenever fields change (only in create mode)
    useEffect(() => {
        if (!isEditMode && fields.length > 0) {
            localStorage.setItem('cms_schema_current', JSON.stringify(fields));
        } else if (!isEditMode) {
            localStorage.removeItem('cms_schema_current');
        }
    }, [fields, isEditMode]);

    const handleAddTag = () => {
        const trimmedTag = currentTag.trim();
        if (trimmedTag && !tags.includes(trimmedTag)) {
            setTags([...tags, trimmedTag]);
            setCurrentTag("");
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    const handleTagKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleAddTag();
        }
    };

    const detectFieldType = (value: any): FieldType => {
        if (value === null) return "null";
        if (value === undefined) return "undefined";
        if (Array.isArray(value)) return "array";
        if (typeof value === "object") return "object";
        if (typeof value === "boolean") return "boolean";
        if (typeof value === "number") {
            if (Number.isInteger(value)) return "int32";
            return "double";
        }
        if (typeof value === "string") {
            // Check if it's a date
            if (!isNaN(Date.parse(value)) && value.includes("T")) return "date";
            // Check if it's an email
            if (value.includes("@") && value.includes(".")) return "email";
            // Check if it's an ObjectId pattern
            if (/^[0-9a-fA-F]{24}$/.test(value)) return "objectid";
            return "string";
        }
        return "string";
    };

    const jsonToSchemaFields = (obj: any, parentKey = ""): SchemaField[] => {
        const fields: SchemaField[] = [];

        for (const [key, value] of Object.entries(obj)) {
            const fieldType = detectFieldType(value);
            const field: SchemaField = {
                id: generateId(),
                name: key,
                type: fieldType,
                required: false,
            };

            if (fieldType === "object" && value !== null) {
                field.children = jsonToSchemaFields(value as any, key);
            } else if (fieldType === "array" && Array.isArray(value) && value.length > 0) {
                // For arrays, use the first element as the template
                const firstElement = value[0];
                if (typeof firstElement === "object" && firstElement !== null) {
                    field.children = jsonToSchemaFields(firstElement, key);
                } else {
                    // For primitive arrays, create a single child field
                    field.children = [{
                        id: generateId(),
                        name: "item",
                        type: detectFieldType(firstElement),
                        required: false,
                    }];
                }
            }

            fields.push(field);
        }

        return fields;
    };

    const handleJsonPaste = () => {
        try {
            const parsed = JSON.parse(jsonInput);
            const newFields = jsonToSchemaFields(parsed);
            setFields(newFields);
            setJsonInput("");
            setShowJsonInput(false);
        } catch (error) {
            toast.error('Invalid JSON format', {
                description: 'Please check your input and try again.'
            });
        }
    };

    const handleClearSchema = () => {
        showConfirm(
            "Clear Schema",
            "Are you sure you want to clear the entire schema? You can restore it later if needed.",
            () => {
                // Backup current schema before clearing
                if (fields.length > 0) {
                    localStorage.setItem('cms_schema_backup', JSON.stringify(fields));
                    setHasBackup(true);
                }
                setFields([]);
                setShowJsonInput(false);
            }
        );
    };

    const handleRestoreSchema = () => {
        const backup = localStorage.getItem('cms_schema_backup');
        if (backup) {
            try {
                const restoredFields = JSON.parse(backup);
                setFields(restoredFields);
                localStorage.removeItem('cms_schema_backup');
                setHasBackup(false);
            } catch (error) {
                toast.error('Restore failed', {
                    description: 'Unable to restore schema backup.'
                });
            }
        }
    };

    const addField = (parentId?: string) => {
        const newField: SchemaField = {
            id: generateId(),
            name: "",
            type: "string",
            required: false,
        };

        if (!parentId) {
            setFields([...fields, newField]);
        } else {
            setFields(addFieldToParent(fields, parentId, newField));
        }
    };

    const addFieldToParent = (fieldList: SchemaField[], parentId: string, newField: SchemaField): SchemaField[] => {
        return fieldList.map(field => {
            if (field.id === parentId) {
                return {
                    ...field,
                    children: [...(field.children || []), newField]
                };
            }
            if (field.children) {
                return {
                    ...field,
                    children: addFieldToParent(field.children, parentId, newField)
                };
            }
            return field;
        });
    };

    const updateField = (fieldId: string, updates: Partial<SchemaField>) => {
        // In edit mode, prevent editing original fields' name and type
        // but allow changing the "required" property and "validationId"
        if (isEditMode && originalFieldIds.has(fieldId)) {
            // Only allow required and validationId updates for existing fields
            if (updates.name !== undefined || updates.type !== undefined) {
                toast.error('Edit restricted', {
                    description: "Only 'Required' status and validation settings can be modified for existing fields."
                });
                return;
            }
        }
        setFields(updateFieldInList(fields, fieldId, updates));
    };

    const updateFieldInList = (fieldList: SchemaField[], fieldId: string, updates: Partial<SchemaField>): SchemaField[] => {
        return fieldList.map(field => {
            if (field.id === fieldId) {
                const updatedField = { ...field, ...updates };

                // Handle validationId removal - keep it as null instead of deleting
                // This way the backend knows to remove it
                if ('validationId' in updates && (updates.validationId === null || updates.validationId === undefined)) {
                    // Set to null explicitly to signal removal to backend
                    updatedField.validationId = null as any;
                }

                // Initialize children array for object/array types
                if ((updates.type === "object" || updates.type === "array") && !updatedField.children) {
                    updatedField.children = [];
                }
                // Remove children if changing from object/array to primitive type
                if (updates.type && updates.type !== "object" && updates.type !== "array") {
                    delete updatedField.children;
                }
                return updatedField;
            }
            if (field.children) {
                return {
                    ...field,
                    children: updateFieldInList(field.children, fieldId, updates)
                };
            }
            return field;
        });
    };

    const deleteField = (fieldId: string) => {
        // In edit mode, prevent deleting original fields
        if (isEditMode && originalFieldIds.has(fieldId)) {
            toast.error('Delete restricted', {
                description: 'Existing fields cannot be deleted. You can only add new fields.'
            });
            return;
        }
        setFields(deleteFieldFromList(fields, fieldId));
    };

    const deleteFieldFromList = (fieldList: SchemaField[], fieldId: string): SchemaField[] => {
        return fieldList.filter(field => {
            if (field.id === fieldId) return false;
            if (field.children) {
                field.children = deleteFieldFromList(field.children, fieldId);
            }
            return true;
        });
    };

    const toggleCollapse = (fieldId: string) => {
        setFields(toggleFieldCollapse(fields, fieldId));
    };

    const toggleFieldCollapse = (fieldList: SchemaField[], fieldId: string): SchemaField[] => {
        return fieldList.map(field => {
            if (field.id === fieldId) {
                return { ...field, collapsed: !field.collapsed };
            }
            if (field.children) {
                return {
                    ...field,
                    children: toggleFieldCollapse(field.children, fieldId)
                };
            }
            return field;
        });
    };

    const handleDragEnd = (event: DragEndEvent, parentId?: string) => {
        const { active, over } = event;

        if (!over || active.id === over.id) {
            return;
        }

        if (!parentId) {
            // Reorder top-level fields
            const oldIndex = fields.findIndex(field => field.id === active.id);
            const newIndex = fields.findIndex(field => field.id === over.id);

            if (oldIndex !== -1 && newIndex !== -1) {
                setFields(arrayMove(fields, oldIndex, newIndex));
            }
        } else {
            // Reorder nested fields
            setFields(reorderNestedFields(fields, parentId, active.id as string, over.id as string));
        }
    };

    const reorderNestedFields = (fieldList: SchemaField[], parentId: string, activeId: string, overId: string): SchemaField[] => {
        return fieldList.map(field => {
            if (field.id === parentId && field.children) {
                const oldIndex = field.children.findIndex(child => child.id === activeId);
                const newIndex = field.children.findIndex(child => child.id === overId);

                if (oldIndex !== -1 && newIndex !== -1) {
                    return {
                        ...field,
                        children: arrayMove(field.children, oldIndex, newIndex)
                    };
                }
            }
            if (field.children) {
                return {
                    ...field,
                    children: reorderNestedFields(field.children, parentId, activeId, overId)
                };
            }
            return field;
        });
    };

    const renderField = (field: SchemaField, level: number = 0, parentId?: string) => {
        const hasChildren = field.type === "object" || field.type === "array";
        const isCollapsed = field.collapsed && hasChildren;
        const isOriginalField = isEditMode && originalFieldIds.has(field.id);

        return (
            <SortableFieldItem
                key={field.id}
                field={field}
                level={level}
                render={(listeners, attributes, setNodeRef, isDragging, style) => (
                    <div className="mb-2">
                        <div
                            className={`flex items-center gap-2 p-2 bg-white border rounded hover:border-gray-300 transition-colors flex-wrap ${isOriginalField ? 'border-blue-300 bg-blue-50' : 'border-gray-200'
                                }`}
                            style={{ marginLeft: `${level * 20}px` }}
                        >
                            {isOriginalField && (
                                <div className="text-xs text-blue-600 font-semibold mr-1" title="Original field - cannot edit type or delete">
                                    ⚠️
                                </div>
                            )}

                            <div {...listeners} className="cursor-move text-gray-400 hover:text-gray-600">
                                <IoMdMenu className="text-sm" />
                            </div>

                            <input
                                type="text"
                                value={field.name}
                                onChange={(e) => updateField(field.id, { name: e.target.value })}
                                placeholder="Field name"
                                disabled={isOriginalField}
                                className={`flex-1 text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${isOriginalField ? 'bg-gray-100 cursor-not-allowed' : ''
                                    }`}
                            />

                            <select
                                value={field.type}
                                onChange={(e) => updateField(field.id, { type: e.target.value as FieldType })}
                                disabled={isOriginalField}
                                className={`text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${isOriginalField ? 'bg-gray-100 cursor-not-allowed' : ''
                                    }`}
                            >
                                <option value="object">Object</option>
                                <option value="array">Array</option>
                                <option value="image">Image</option>
                                <option value="number">Number</option>
                                <option value="boolean">Boolean</option>
                                <option value="date">Date</option>
                                <option value="email">Email</option>
                                <option value="int32">Int32</option>
                                <option value="int64">Int64</option>
                                <option value="string">String</option>
                                <option value="double">Double</option>
                                <option value="decimal128">Decimal128</option>
                                <option value="objectid">ObjectId</option>
                                <option value="timestamp">Timestamp</option>
                                <option value="binary">Binary</option>
                                <option value="code">Code</option>
                                <option value="bsonregexp">BSONRegExp</option>
                                <option value="bsonsymbol">BSONSymbol</option>
                                <option value="null">Null</option>
                                <option value="undefined">Undefined</option>
                                <option value="maxkey">MaxKey</option>
                                <option value="minkey">MinKey</option>
                            </select>

                            <label className="flex items-center gap-1 text-xs text-gray-600">
                                <input
                                    type="checkbox"
                                    checked={field.required}
                                    onChange={(e) => updateField(field.id, { required: e.target.checked })}
                                    className="w-3 h-3 cursor-pointer"
                                />
                                Required
                            </label>

                            <label className="flex items-center gap-1 text-xs text-gray-600">
                                <input
                                    type="checkbox"
                                    checked={field.isUnique || false}
                                    onChange={(e) => updateField(field.id, { isUnique: e.target.checked })}
                                    className="w-3 h-3 cursor-pointer"
                                />
                                Unique
                            </label>

                            {/* Validation Checkbox - Only show for non-object/array types */}
                            {!hasChildren && (
                                <label className="flex items-center gap-1 text-xs text-gray-600">
                                    <input
                                        type="checkbox"
                                        checked={field.validationId !== undefined && field.validationId !== null}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                // Just set an empty string, user will select collection
                                                updateField(field.id, { validationId: '' });
                                            } else {
                                                // Remove validationId by setting to null (will be deleted in updateFieldInList)
                                                const updates: any = { validationId: null };
                                                updateField(field.id, updates);
                                            }
                                        }}
                                        className="w-3 h-3 cursor-pointer"
                                    />
                                    Validate
                                </label>
                            )}

                            {hasChildren && (
                                <button
                                    onClick={() => addField(field.id)}
                                    className="text-xs px-2 py-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                    title={isOriginalField ? "Add new nested field" : "Add nested field"}
                                >
                                    <FiPlus />
                                </button>
                            )}

                            {!isOriginalField && (
                                <button
                                    onClick={() => deleteField(field.id)}
                                    className="text-xs px-2 py-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                                >
                                    <FiTrash2 />
                                </button>
                            )}

                            {hasChildren && (
                                <button
                                    onClick={() => toggleCollapse(field.id)}
                                    className="text-xs px-2 py-1 text-gray-500 hover:bg-gray-100 rounded transition-colors"
                                    title={isCollapsed ? "Expand" : "Collapse"}
                                >
                                    {isCollapsed ? <FiChevronRight /> : <FiChevronDown />}
                                </button>
                            )}
                        </div>

                        {/* Validation Collection Selector */}
                        {field.validationId !== undefined && field.validationId !== null && !hasChildren && (
                            <div className="mt-2 ml-8 p-2 bg-gray-50 border border-gray-200 rounded">
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Select Collection for Validation
                                </label>
                                <p className="text-xs text-gray-500 mb-2">
                                    Values for this field must match record IDs from the selected collection
                                </p>

                                {/* Custom Dropdown */}
                                <div className="relative collection-dropdown-container">
                                    {isLoadingCollections ? (
                                        <div className="px-2 py-1.5 text-xs text-gray-500 bg-white border border-gray-300 rounded">
                                            Loading collections...
                                        </div>
                                    ) : collectionsError ? (
                                        <div className="px-2 py-1.5 text-xs text-red-600 bg-white border border-red-300 rounded">
                                            Failed to load collections
                                        </div>
                                    ) : (
                                        <>
                                            {/* Dropdown Trigger */}
                                            <button
                                                type="button"
                                                onClick={() => setShowCollectionDropdown(showCollectionDropdown === field.id ? null : field.id)}
                                                className="w-full text-xs px-2 py-1.5 border border-gray-300 rounded bg-white text-left focus:outline-none focus:ring-1 focus:ring-blue-500 flex items-center justify-between"
                                            >
                                                <span className={field.validationId ? 'text-gray-900' : 'text-gray-500'}>
                                                    {field.validationId
                                                        ? availableCollections.find(c => c.collectionId === field.validationId)?.name || '-- Select Collection --'
                                                        : '-- Select Collection --'
                                                    }
                                                </span>
                                                <svg className={`w-4 h-4 transition-transform ${showCollectionDropdown === field.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </button>

                                            {/* Dropdown Menu */}
                                            {showCollectionDropdown === field.id && (
                                                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded shadow-lg max-h-60 overflow-hidden">
                                                    {/* Search Input Inside Dropdown */}
                                                    <div className="p-2 border-b border-gray-200">
                                                        <input
                                                            type="text"
                                                            placeholder="Search collections..."
                                                            value={collectionSearch}
                                                            onChange={(e) => setCollectionSearch(e.target.value)}
                                                            className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                            onClick={(e) => e.stopPropagation()}
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                        />
                                                    </div>

                                                    {/* Options List */}
                                                    <div className="max-h-48 overflow-y-auto">
                                                        {availableCollections
                                                            .filter(col => {
                                                                // Exclude self-reference
                                                                if (col.collectionId === editCollectionId) return false;
                                                                // Apply search filter
                                                                if (!collectionSearch.trim()) return true;
                                                                const searchLower = collectionSearch.toLowerCase();
                                                                return (
                                                                    col.name.toLowerCase().includes(searchLower) ||
                                                                    col.collectionId.toLowerCase().includes(searchLower) ||
                                                                    (col.description && col.description.toLowerCase().includes(searchLower))
                                                                );
                                                            })
                                                            .map(collection => (
                                                                <div
                                                                    key={collection.collectionId}
                                                                    onClick={() => {
                                                                        updateField(field.id, { validationId: collection.collectionId });
                                                                        setShowCollectionDropdown(null);
                                                                        setCollectionSearch('');
                                                                    }}
                                                                    className={`px-3 py-2 text-xs cursor-pointer hover:bg-blue-50 transition-colors ${field.validationId === collection.collectionId ? 'bg-blue-100 text-blue-900 font-medium' : 'text-gray-900'
                                                                        }`}
                                                                >
                                                                    <div className="font-medium">{collection.name}</div>
                                                                    <div className="text-gray-500 text-xs font-mono">
                                                                        {collection.collectionId.substring(0, 8)}...
                                                                    </div>
                                                                </div>
                                                            ))}

                                                        {availableCollections.filter(col => {
                                                            if (col.collectionId === editCollectionId) return false;
                                                            if (!collectionSearch.trim()) return true;
                                                            const searchLower = collectionSearch.toLowerCase();
                                                            return (
                                                                col.name.toLowerCase().includes(searchLower) ||
                                                                col.collectionId.toLowerCase().includes(searchLower) ||
                                                                (col.description && col.description.toLowerCase().includes(searchLower))
                                                            );
                                                        }).length === 0 && (
                                                                <div className="px-3 py-2 text-xs text-gray-500 italic text-center">
                                                                    {collectionSearch.trim() ? `No collections match "${collectionSearch}"` : 'No collections available'}
                                                                </div>
                                                            )}
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {hasChildren && !isCollapsed && field.children && (
                            <div className="mt-1">
                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragEnd={(e) => handleDragEnd(e, field.id)}
                                >
                                    <SortableContext
                                        items={field.children.map(child => child.id)}
                                        strategy={verticalListSortingStrategy}
                                    >
                                        {field.children.map(child => renderField(child, level + 1, field.id))}
                                    </SortableContext>
                                </DndContext>
                            </div>
                        )}
                    </div>
                )}
            />
        );
    };

    const generatePreviewData = (fieldList: SchemaField[]): any => {
        const obj: any = {};
        fieldList.forEach(field => {
            if (!field.name) return;

            switch (field.type) {
                case "string":
                case "email":
                    obj[field.name] = "Sample text";
                    break;
                case "image":
                    obj[field.name] = "https://example.com/image.jpg";
                    break;
                case "number":
                case "double":
                    obj[field.name] = 0.0;
                    break;
                case "int32":
                    obj[field.name] = 0;
                    break;
                case "int64":
                    obj[field.name] = 0;
                    break;
                case "decimal128":
                    obj[field.name] = "0.00";
                    break;
                case "boolean":
                    obj[field.name] = false;
                    break;
                case "date":
                case "timestamp":
                    obj[field.name] = new Date().toISOString();
                    break;
                case "objectid":
                    obj[field.name] = "507f1f77bcf86cd799439011";
                    break;
                case "binary":
                    obj[field.name] = "<Binary Data>";
                    break;
                case "code":
                    obj[field.name] = "function() { }";
                    break;
                case "bsonregexp":
                    obj[field.name] = "/pattern/i";
                    break;
                case "bsonsymbol":
                    obj[field.name] = "symbol";
                    break;
                case "null":
                    obj[field.name] = null;
                    break;
                case "undefined":
                    obj[field.name] = undefined;
                    break;
                case "maxkey":
                    obj[field.name] = "MaxKey";
                    break;
                case "minkey":
                    obj[field.name] = "MinKey";
                    break;
                case "object":
                    obj[field.name] = field.children ? generatePreviewData(field.children) : {};
                    break;
                case "array":
                    obj[field.name] = field.children ? [generatePreviewData(field.children)] : [];
                    break;
            }
        });
        return obj;
    };

    const generateFullPreview = () => {
        return generatePreviewData(fields);
    };

    /* ========================================================================
       SCHEMA TRANSFORMATION LOGIC FOR CREATE & UPDATE
       ========================================================================
       
       CREATE MODE:
       - Send complete schema with all fields
       - All fields are new, fully editable
       - Use transformSchemaToBackendFormat(fields) for entire schema
       
       EDIT MODE:
       - Split into two parts: newSchemaFields + existingFieldUpdates
       
       NEW SCHEMA FIELDS (Top-level only):
       - Only includes new fields added at root level
       - Does NOT include fields added inside existing arrays/objects
       - Those nested new fields are sent as part of existingFieldUpdates
       
       EXISTING FIELD UPDATES:
       - Includes all original fields with their updateable properties
       - Updateable: required, isUnique, validationId
       - NOT updateable: name, type (enforced in UI)
       - For array/object types: ALWAYS includes complete nested structure
       - This allows adding new nested fields inside existing containers
       - Nested fields can also have their required/unique/validationId updated
       
       BACKEND EXPECTATIONS:
       - newSchemaFields: Merged as new top-level fields in schema
       - existingFieldUpdates: Updates existing fields, merges nested changes
       - Fields with 'fields' property will have their nested structure merged
       
       ======================================================================== */

    // Transform SchemaField[] to backend schema format
    const transformSchemaToBackendFormat = (fieldList: SchemaField[]): any => {
        const schema: any = {};

        fieldList.forEach(field => {
            if (!field.name) return;

            const fieldSchema: any = {
                type: field.type,
                required: field.required,
                isUnique: field.isUnique || false
            };

            // Handle validationId - send null explicitly if it was removed
            if (field.validationId === null) {
                fieldSchema.validationId = null;
            } else if (field.validationId && field.validationId.trim() !== '') {
                fieldSchema.validationId = field.validationId;
            }

            // Handle array type
            if (field.type === 'array' && field.children && field.children.length > 0) {
                fieldSchema.isArray = true;
                fieldSchema.fields = transformSchemaToBackendFormat(field.children);
            }
            // Handle object type
            else if (field.type === 'object' && field.children && field.children.length > 0) {
                fieldSchema.fields = transformSchemaToBackendFormat(field.children);
            }

            schema[field.name] = fieldSchema;
        });

        return schema;
    };

    // Get only new TOP-LEVEL fields added after original schema
    // 
    // TEST CASES:
    // 1. Add new string field at root → Should be in newSchemaFields
    // 2. Add new array field at root → Should be in newSchemaFields with its children
    // 3. Add field inside existing array → Should NOT be in newSchemaFields (handled in existingFieldUpdates)
    // 4. Add nested object inside new field → Should be in newSchemaFields as part of parent
    const getNewSchemaFields = (): any => {
        const newFields: SchemaField[] = [];

        // Only collect top-level fields that are new (not nested within existing fields)
        fields.forEach(field => {
            if (!originalFieldIds.has(field.id)) {
                newFields.push(field);
            }
        });

        return transformSchemaToBackendFormat(newFields);
    };

    // Get updates for existing fields (including nested field changes)
    // 
    // WHAT CAN BE UPDATED ON EXISTING FIELDS:
    // - required (true/false)
    // - isUnique (true/false)  
    // - validationId (set new, change existing, or remove by setting to null)
    // - fields (add/remove nested fields inside array/object types)
    //
    // WHAT CANNOT BE UPDATED ON EXISTING FIELDS:
    // - name (field name is immutable)
    // - type (field type is immutable)
    //
    // TEST CASES:
    // 1. Change required on existing field → Should update required only
    // 2. Change unique on existing field → Should update isUnique only
    // 3. Set validation collection on existing field → Should add validationId
    // 4. Remove validation collection → Should set validationId to null
    // 5. Add new field inside existing array → Should include full fields with new nested field
    // 6. Add field inside existing object → Should include full fields with new nested field
    // 7. Existing array with no changes → Should update required/unique but not include fields
    // 8. Change required on nested existing field inside array → Should include full nested structure
    // 9. Multiple levels of nesting → Should handle recursively
    const getExistingFieldUpdates = (): any => {
        const updates: any = {};

        const processField = (field: SchemaField, isTopLevel: boolean = true) => {
            // Only process original (existing) fields
            if (!originalFieldIds.has(field.id)) {
                return;
            }

            if (!field.name) {
                return;
            }

            // Build the update object for this existing field
            const fieldUpdate: any = {
                required: field.required,
                isUnique: field.isUnique || false
            };

            // Handle validationId (can be set, changed, or removed)
            if (field.validationId === null || field.validationId === '') {
                fieldUpdate.validationId = null;
            } else if (field.validationId && field.validationId.trim() !== '') {
                fieldUpdate.validationId = field.validationId;
            }

            // Check if this field is array or object type
            const isArrayType = field.type === "array";
            const isObjectType = field.type === "object";
            const hasChildren = (isArrayType || isObjectType) && field.children && field.children.length > 0;

            if (hasChildren) {
                // For array/object fields, ALWAYS include the complete nested structure
                // This is necessary because:
                // 1. New fields might have been added inside
                // 2. Existing nested fields might have been updated (required, unique, validationId)
                // 3. Backend needs the complete structure to properly merge changes

                // Transform all children (both original and new)
                const nestedSchema = transformSchemaToBackendFormat(field.children!);

                // Always include fields property for array/object types that have children
                if (Object.keys(nestedSchema).length > 0) {
                    fieldUpdate.fields = nestedSchema;
                    fieldUpdate.type = field.type;

                    if (isArrayType) {
                        fieldUpdate.isArray = true;
                    }
                }
            }

            // Only add to updates if this is a top-level field
            // (nested existing fields are handled as part of their parent's fields property)
            if (isTopLevel) {
                updates[field.name] = fieldUpdate;
            }
        };

        // Process only top-level fields
        fields.forEach(field => {
            processField(field, true);
        });

        return updates;
    };

    // Create collection mutation
    const createCollectionMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await apiClient.post(API_ENDPOINTS.COLLECTION, data);
            return response.data;
        },
        onSuccess: (data) => {
            // Clear localStorage after successful save
            localStorage.removeItem('cms_schema_current');
            localStorage.removeItem('cms_schema_backup');

            // Invalidate collections query to refresh the list
            queryClient.invalidateQueries({ queryKey: ['collections'] });

            toast.success('Collection created!', {
                description: 'Your new collection is ready to use.'
            });

            // Navigate back to CMS page after a short delay
            setTimeout(() => {
                router.push('/dashboard/apps/cms');
            }, 1500);
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.message || error.message || 'Failed to create collection';
            toast.error('Failed to create collection', {
                description: errorMessage
            });
        }
    });

    // Update collection mutation
    const updateCollectionMutation = useMutation({
        mutationFn: async (data: any) => {
            if (!editCollectionId || !workspaceId) throw new Error('Missing collection ID or workspace ID');
            const response = await apiClient.put(
                API_ENDPOINTS.UPDATE_COLLECTION(editCollectionId, workspaceId),
                data
            );
            return response.data;
        },
        onSuccess: (data) => {
            // Invalidate all collection queries to refresh data everywhere
            queryClient.invalidateQueries({ queryKey: ['collections'] });
            queryClient.invalidateQueries({ queryKey: ['collection', editCollectionId] });

            toast.success('Collection updated!', {
                description: 'Your changes have been saved.'
            });

            // Navigate back to CMS page after a short delay
            setTimeout(() => {
                router.push('/dashboard/apps/cms');
            }, 1500);
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update collection';
            toast.error('Failed to update collection', {
                description: errorMessage
            });
        }
    });

    const handleSave = () => {
        if (!collectionName.trim()) {
            toast.error('Name required', {
                description: 'Please enter a collection name.'
            });
            return;
        }
        if (fields.length === 0) {
            toast.error('Fields required', {
                description: 'Please add at least one field.'
            });
            return;
        }
        if (!workspaceId) {
            toast.error('Workspace missing', {
                description: 'Please select a workspace from the sidebar.'
            });
            return;
        }

        if (isEditMode) {
            // Update mode - send only new fields and updates for existing fields
            const newSchemaFields = getNewSchemaFields();
            const existingFieldUpdates = getExistingFieldUpdates();

            console.log('=== EDIT MODE DEBUG ===');
            console.log('Original Field IDs:', Array.from(originalFieldIds));
            console.log('Current Fields:', fields);
            console.log('New Schema Fields (top-level only):', JSON.stringify(newSchemaFields, null, 2));
            console.log('Existing Field Updates (with nested changes):', JSON.stringify(existingFieldUpdates, null, 2));

            const updateData: any = {
                name: collectionName,
                description: description || '',
                tags,
                sendEmail,
                receiveEmail: receiveEmail.trim() || ''
            };

            // Only include newSchemaFields if there are any
            if (Object.keys(newSchemaFields).length > 0) {
                updateData.newSchemaFields = newSchemaFields;
                console.log('✓ Including newSchemaFields');
            } else {
                console.log('✗ No new top-level fields to add');
            }

            // Only include existingFieldUpdates if there are any
            if (Object.keys(existingFieldUpdates).length > 0) {
                updateData.existingFieldUpdates = existingFieldUpdates;
                console.log('✓ Including existingFieldUpdates');
            } else {
                console.log('✗ No existing field updates');
            }

            console.log('Final Update Payload:', JSON.stringify(updateData, null, 2));
            console.log('======================');

            updateCollectionMutation.mutate(updateData);
        } else {
            // Create mode - send full schema plus email settings
            const backendSchema = transformSchemaToBackendFormat(fields);

            const collectionData = {
                name: collectionName,
                description: description || '',
                workspaceId,
                tags,
                schema: backendSchema,
                sendEmail,
                receiveEmail: receiveEmail.trim() || ''
            };

            createCollectionMutation.mutate(collectionData);
        }
    };

    // Prevent hydration mismatch or show loading while fetching collection
    if (!mounted || (isEditMode && isLoadingCollection)) {
        return (
            <DashboardLayout>
                <div className="p-6">
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-xs text-gray-500">Loading...</p>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            {/* Confirm Modal */}
            {confirmModal.isOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {confirmModal.title}
                            </h3>
                            <p className="text-sm text-gray-600 mb-6">
                                {confirmModal.message}
                            </p>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    onClick={handleConfirmModalCancel}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmModalConfirm}
                                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors"
                                >
                                    OK
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="p-4 pb-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push("/dashboard/apps/cms")}
                            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                        >
                            <FiArrowLeft className="text-lg" />
                        </button>
                        <div>
                            <h1 className="text-xl font-semibold text-gray-900">
                                {isEditMode ? 'Edit Collection' : 'Create Collection'}
                            </h1>
                            <p className="text-xs text-gray-500 mt-1">
                                {isEditMode
                                    ? 'Update collection details and add new schema fields'
                                    : 'Define your collection schema'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={handleSave}
                        disabled={createCollectionMutation.isPending || updateCollectionMutation.isPending}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {(createCollectionMutation.isPending || updateCollectionMutation.isPending) ? (
                            <>
                                <svg className="animate-spin h-3.5 w-3.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                {isEditMode ? 'Updating...' : 'Creating...'}
                            </>
                        ) : (
                            <>
                                <FiSave className="text-sm" />
                                {isEditMode ? 'Update Collection' : 'Create Collection'}
                            </>
                        )}
                    </button>
                </div>

                {isEditMode && (
                    <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
                        <p className="text-xs text-blue-800">
                            <strong>Edit Mode:</strong> You can update collection name, description, and tags.
                            For schema, you can only <strong>add new fields</strong> - existing fields cannot be modified or removed.
                        </p>
                    </div>
                )}

                {/* Collection Details */}
                <div className="bg-white border border-gray-200 rounded p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Collection Name *
                            </label>
                            <input
                                type="text"
                                value={collectionName}
                                onChange={(e) => setCollectionName(e.target.value)}
                                placeholder="e.g., Blog Posts"
                                className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Description
                            </label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Brief description of this collection"
                                className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Receive Email
                            </label>
                            <input
                                type="email"
                                value={receiveEmail}
                                onChange={(e) => setReceiveEmail(e.target.value)}
                                placeholder="email@example.com"
                                className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Tags
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={currentTag}
                                    onChange={(e) => setCurrentTag(e.target.value)}
                                    onKeyPress={handleTagKeyPress}
                                    placeholder="Add a tag and press Enter"
                                    className="flex-1 text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                <button
                                    onClick={handleAddTag}
                                    className="px-3 py-2 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1"
                                >
                                    <FiPlus className="text-xs" />
                                    Add
                                </button>
                            </div>
                            {tags.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {tags.map((tag) => (
                                        <span
                                            key={tag}
                                            className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                                        >
                                            {tag}
                                            <button
                                                onClick={() => handleRemoveTag(tag)}
                                                className="text-gray-500 hover:text-red-600 transition-colors"
                                            >
                                                <FiX className="text-xs" />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Email Notifications
                            </label>
                            <div className="flex items-center h-10">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={sendEmail}
                                        onChange={(e) => setSendEmail(e.target.checked)}
                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                                    />
                                    <span className="text-xs text-gray-700">
                                        Send email notifications
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Schema Builder - Split View */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-4 h-[calc(100vh-310px)]">
                {/* Left Side - Schema Structure */}
                <div className="bg-white border border-gray-200 rounded overflow-hidden flex flex-col h-full">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 flex-shrink-0">
                        <h2 className="text-xs font-semibold text-gray-900">Schema Structure</h2>
                        <div className="flex items-center gap-2 flex-wrap">
                            {!isEditMode && fields.length === 0 ? (
                                <>
                                    {hasBackup && (
                                        <button
                                            onClick={handleRestoreSchema}
                                            className="px-2 py-1 text-xs font-medium text-gray-600 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                        >
                                            Restore
                                        </button>
                                    )}
                                    <button
                                        onClick={() => setShowJsonInput(!showJsonInput)}
                                        className="px-2 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                    >
                                        {showJsonInput ? "Hide JSON" : "Add JSON"}
                                    </button>
                                </>
                            ) : !isEditMode && fields.length > 0 ? (
                                <button
                                    onClick={handleClearSchema}
                                    className="px-2 py-1 text-xs font-medium text-red-600 bg-white border border-red-300 rounded hover:bg-red-50 transition-colors"
                                >
                                    Clear Schema
                                </button>
                            ) : null}
                            <button
                                onClick={() => addField()}
                                className="px-2 py-1 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors flex items-center gap-1"
                            >
                                <FiPlus className="text-xs" />
                                {isEditMode ? 'Add New Field' : 'Add Field'}
                            </button>
                        </div>
                    </div>

                    {/* JSON Input Section */}
                    {showJsonInput && (
                        <div className="p-4 bg-gray-50 border-b border-gray-200 flex-shrink-0">
                            <label className="block text-xs font-medium text-gray-700 mb-2">
                                Paste JSON Schema
                            </label>
                            <textarea
                                value={jsonInput}
                                onChange={(e) => setJsonInput(e.target.value)}
                                placeholder='{"name": "John", "age": 30, "email": "john@example.com"}'
                                className="w-full text-xs px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                                rows={6}
                            />
                            <div className="flex items-center gap-2 mt-2">
                                <button
                                    onClick={handleJsonPaste}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:bg-primary/90 transition-colors"
                                >
                                    Import Schema
                                </button>
                                <button
                                    onClick={() => {
                                        setJsonInput("");
                                        setShowJsonInput(false);
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="p-4 flex-1 overflow-y-auto">
                        {fields.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-xs text-gray-500 mb-3">No fields added yet</p>
                                <button
                                    onClick={() => addField()}
                                    className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                >
                                    Add First Field
                                </button>
                            </div>
                        ) : (
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={(event) => handleDragEnd(event)}
                            >
                                <SortableContext
                                    items={fields.map(field => field.id)}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {fields.map(field => renderField(field))}
                                </SortableContext>
                            </DndContext>
                        )}
                    </div>
                </div>

                {/* Right Side - Preview */}
                <div className="bg-white border border-gray-200 rounded overflow-hidden flex flex-col h-full">
                    <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex-shrink-0">
                        <h2 className="text-xs font-semibold text-gray-900">Schema Preview</h2>
                    </div>
                    <div className="p-4 flex-1 overflow-y-auto">
                        {fields.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-xs text-gray-500">Add fields to see preview</p>
                            </div>
                        ) : (
                            <pre className="text-xs text-gray-800 bg-gray-50 p-4 rounded overflow-x-auto">
                                {JSON.stringify(generateFullPreview(), null, 2)}
                            </pre>
                        )}
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}

export default function CreateCollectionPage() {
    return (
        <Suspense fallback={
            <DashboardLayout>
                <div className="flex items-center justify-center h-screen">
                    <div className="text-center">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status">
                            <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">Loading...</span>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        }>
            <CreateCollectionContent />
        </Suspense>
    );
}