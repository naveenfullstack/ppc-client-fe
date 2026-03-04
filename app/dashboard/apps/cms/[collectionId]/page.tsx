"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useToast } from "@/shared/components/alerts";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { FiPlus, FiArrowLeft, FiChevronRight } from "react-icons/fi";
import { BiSearch } from "react-icons/bi";
import { FiCopy, FiCheck } from "react-icons/fi";
import { MdDragIndicator } from "react-icons/md";
import AddRecordModal from "./components/AddRecordModal";
import ConfirmModal from "./components/ConfirmModal";
import { useCollection } from "@/shared/hooks/apps/cms/useCollection";
import { useUpdateCollection } from "@/shared/hooks/apps/cms/useUpdateCollection";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';

interface NavigationPath {
    label: string;
    recordIndex?: number;
    fieldPath: string[];
}

export default function CollectionDetailPage() {
    const router = useRouter();
    const params = useParams();
    const collectionId = params.collectionId as string;
    const toast = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [navigationPath, setNavigationPath] = useState<NavigationPath[]>([]);
    const [isAddRecordModalOpen, setIsAddRecordModalOpen] = useState(false);
    const [newRecordData, setNewRecordData] = useState<any>({});
    const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
    const [editingRecordIndex, setEditingRecordIndex] = useState<number | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        recordIndex: number | null;
        isNestedDelete: boolean;
    }>({ isOpen: false, recordIndex: null, isNestedDelete: false });
    const [mounted, setMounted] = useState(false);

    // Ensure consistent hydration
    useEffect(() => {
        setMounted(true);
    }, []);
    const [selectedRecords, setSelectedRecords] = useState<number[]>([]);
    const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
    const [editingObjectField, setEditingObjectField] = useState<{
        recordIndex: number;
        fieldPath: string[];
        fieldName: string;
    } | null>(null);

    // Fetch collection data from API
    const { data, isLoading, error } = useCollection(collectionId);
    const collectionData = data?.collection;

    // Update collection mutation
    const updateCollectionMutation = useUpdateCollection(collectionId);

    // Drag and drop sensors
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Handle drag end
    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (!over || active.id === over.id || !collectionData) {
            return;
        }

        const currentData = getCurrentData();
        const oldIndex = currentData.findIndex((_, idx) => `record-${idx}` === active.id);
        const newIndex = currentData.findIndex((_, idx) => `record-${idx}` === over.id);

        if (oldIndex === -1 || newIndex === -1) return;

        const reorderedData = arrayMove(currentData, oldIndex, newIndex);

        if (navigationPath.length === 0) {
            // Root level - update main records
            updateCollectionMutation.mutate(
                { records: reorderedData },
                {
                    onSuccess: () => {
                        toast.success('Records reordered successfully!', {
                            description: 'Your changes have been saved.'
                        });
                    },
                    onError: (error: any) => {
                        toast.error('Failed to reorder records', {
                            description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                        });
                    }
                }
            );
        } else {
            // Nested level - update nested array
            const updatedRecords = [...collectionData.records];
            const lastNav = navigationPath[navigationPath.length - 1];

            if (lastNav.recordIndex !== undefined) {
                const record = { ...updatedRecords[lastNav.recordIndex] };

                // Navigate to the nested field
                let current: any = record;
                for (let i = 0; i < lastNav.fieldPath.length - 1; i++) {
                    const key = lastNav.fieldPath[i];
                    current[key] = Array.isArray(current[key]) ? [...current[key]] : { ...current[key] };
                    current = current[key];
                }

                const finalKey = lastNav.fieldPath[lastNav.fieldPath.length - 1];
                current[finalKey] = reorderedData;
                updatedRecords[lastNav.recordIndex] = record;

                updateCollectionMutation.mutate(
                    { records: updatedRecords },
                    {
                        onSuccess: () => {
                            toast.success('Items reordered successfully!', {
                                description: 'Your changes have been saved.'
                            });
                        },
                        onError: (error: any) => {
                            toast.error('Failed to reorder items', {
                                description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                            });
                        }
                    }
                );
            }
        }
    };

    // Handle copying ID
    const handleCopyId = async (id: string) => {
        await navigator.clipboard.writeText(id);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    // Get nested value from object using path array
    const getNestedValue = (obj: any, path: string[]): any => {
        let current = obj;
        for (const key of path) {
            if (current === null || current === undefined) return null;
            current = current[key];
        }
        return current;
    };

    // Get current data based on navigation path
    const getCurrentData = (): any[] => {
        if (!collectionData) return [];

        if (navigationPath.length === 0) {
            return collectionData.records;
        }

        const lastNav = navigationPath[navigationPath.length - 1];
        if (lastNav.recordIndex !== undefined) {
            const record = collectionData.records[lastNav.recordIndex];
            const nestedData = getNestedValue(record, lastNav.fieldPath);
            return Array.isArray(nestedData) ? nestedData : [nestedData];
        }

        return collectionData.records;
    };

    // Function to flatten nested objects for display
    const flattenObject = (obj: any, schema: any, prefix = '', recordIndex?: number, parentPath: string[] = []): any => {
        const flattened: any = {};

        for (const key in obj) {
            const value = obj[key];
            const newKey = prefix ? `${prefix}.${key}` : key;
            const currentPath = [...parentPath, key];

            // Get the field definition from schema
            const fieldDef = schema?.[key];

            if (Array.isArray(value)) {
                // For arrays, show count with click handler metadata
                flattened[newKey] = {
                    display: `[${value.length} items]`,
                    isArray: true,
                    recordIndex,
                    fieldPath: currentPath,
                    count: value.length
                };
            } else if (fieldDef?.type === 'object' && fieldDef?.fields && value !== null && typeof value === 'object') {
                // For Object type fields, show as clickable (like arrays) instead of flattening
                flattened[newKey] = {
                    display: '[Object]',
                    isObject: true,
                    recordIndex,
                    fieldPath: currentPath,
                    value: value
                };
            } else if (value !== null && typeof value === 'object') {
                Object.assign(flattened, flattenObject(value, fieldDef?.fields || {}, newKey, recordIndex, currentPath));
            } else {
                flattened[newKey] = value;
            }
        }

        return flattened;
    };

    // Get current schema based on navigation path
    const getCurrentSchema = (): any => {
        if (!collectionData) return {};

        if (navigationPath.length === 0) {
            return collectionData.schema;
        }

        const lastNav = navigationPath[navigationPath.length - 1];
        let schema = collectionData.schema;

        for (const key of lastNav.fieldPath) {
            if (Array.isArray(schema[key])) {
                schema = schema[key][0];
            } else if (schema[key]) {
                const fieldDef = schema[key];
                // If this is an array field, get the fields inside it
                if ((fieldDef.isArray || fieldDef.type === 'array') && fieldDef.fields) {
                    schema = fieldDef.fields;
                } else {
                    schema = schema[key];
                }
            }
        }

        return schema;
    };

    // Check if a value is a field definition (has schema metadata) vs a data field
    const isFieldDefinition = (value: any): boolean => {
        return value && typeof value === 'object' && !Array.isArray(value) && 
               ('type' in value || 'isArray' in value || 'fields' in value || 'required' in value || 'isUnique' in value);
    };

    // Get column names from current schema (not from records)
    const columns = useMemo(() => {
        const currentSchema = getCurrentSchema();
        if (!currentSchema || Object.keys(currentSchema).length === 0) {
            // Fallback to first record if schema is empty
            const currentData = getCurrentData();
            if (!currentData || currentData.length === 0) return [];
            const flattened = flattenObject(currentData[0], currentSchema);
            return Object.keys(flattened);
        }
        
        // Get all column names from schema
        const getColumnsFromSchema = (schema: any, prefix = ''): string[] => {
            const cols: string[] = [];
            Object.entries(schema).forEach(([key, fieldDef]: [string, any]) => {
                // Only process if this looks like a field definition
                if (!isFieldDefinition(fieldDef)) {
                    return;
                }
                
                const fullKey = prefix ? `${prefix}.${key}` : key;
                
                // For arrays and objects, just show the field name (they'll be clickable)
                if (fieldDef?.isArray || fieldDef?.type === 'array' || fieldDef?.type === 'object') {
                    cols.push(fullKey);
                } else if (fieldDef?.fields && typeof fieldDef.fields === 'object') {
                    // Nested object - flatten its fields
                    cols.push(...getColumnsFromSchema(fieldDef.fields, fullKey));
                } else {
                    cols.push(fullKey);
                }
            });
            return cols;
        };
        
        return ['id', ...getColumnsFromSchema(currentSchema)];
    }, [collectionData, navigationPath]);

    // Migrate all records to current schema on load
    useEffect(() => {
        if (!collectionData || !mounted) return;
        
        // Check if any record is missing schema fields
        const currentSchema = collectionData.schema;
        const needsMigration = collectionData.records.some(record => {
            return Object.keys(currentSchema).some(key => {
                if (['isUnique', 'type', 'fields', 'required', 'isArray', 'validationId'].includes(key)) {
                    return false;
                }
                return !(key in record);
            });
        });
        
        if (needsMigration) {
            // Migrate all records to match schema
            const migratedRecords = collectionData.records.map(record => 
                migrateRecordToSchema(record, currentSchema)
            );
            
            // Update collection with migrated records
            updateCollectionMutation.mutate(
                { records: migratedRecords },
                {
                    onSuccess: () => {
                        console.log('Records migrated to new schema');
                    },
                    onError: (error: any) => {
                        console.error('Failed to migrate records:', error);
                    }
                }
            );
        }
    }, [collectionData?.schema, mounted]);

    // Migrate record to match current schema (add missing fields)
    const migrateRecordToSchema = (record: any, schema: any): any => {
        const migratedRecord = { ...record };
        
        Object.entries(schema).forEach(([key, fieldDef]: [string, any]) => {
            // Only process if this looks like a field definition
            if (!isFieldDefinition(fieldDef)) {
                return;
            }
            
            // If field doesn't exist in record, add it with default value
            if (!(key in migratedRecord)) {
                if (fieldDef?.isArray) {
                    migratedRecord[key] = [];
                } else if (fieldDef?.type === 'object' && fieldDef?.fields) {
                    migratedRecord[key] = generateRecordFromSchema(fieldDef.fields);
                } else {
                    // Set default based on type
                    switch (fieldDef?.type) {
                        case 'string':
                        case 'email':
                        case 'image':
                            migratedRecord[key] = '';
                            break;
                        case 'number':
                        case 'int32':
                        case 'int64':
                        case 'double':
                            migratedRecord[key] = 0;
                            break;
                        case 'boolean':
                            migratedRecord[key] = false;
                            break;
                        case 'array':
                            migratedRecord[key] = [];
                            break;
                        default:
                            migratedRecord[key] = '';
                    }
                }
            }
        });
        
        return migratedRecord;
    };

    // Handle opening add record modal
    const handleOpenAddRecord = () => {
        setModalMode('add');
        // Initialize with schema template
        const schemaTemplate = generateRecordFromSchema(getCurrentSchema());
        setNewRecordData(schemaTemplate);
        setEditingRecordIndex(null);
        setIsAddRecordModalOpen(true);
    };

    // Handle opening edit record modal
    const handleOpenEditRecord = (record: any, index: number) => {
        setModalMode('edit');
        // Filter out array fields for editing
        const editableData: any = {};
        Object.entries(record).forEach(([key, value]) => {
            if (!Array.isArray(value)) {
                editableData[key] = value;
            }
        });
        setNewRecordData(editableData);
        setEditingRecordIndex(index);
        setIsAddRecordModalOpen(true);
    };

    // Handle form input change
    const handleInputChange = (field: string, value: any) => {
        setNewRecordData((prev: any) => ({
            ...prev,
            [field]: value
        }));
    };

    // Validate required fields in record data
    const validateRequiredFields = (data: any, schema: any): { isValid: boolean; missingFields: string[] } => {
        const missingFields: string[] = [];
        
        const checkFields = (currentData: any, currentSchema: any, prefix: string = '') => {
            Object.entries(currentSchema).forEach(([key, fieldDef]: [string, any]) => {
                // Skip metadata keys
                if (['isUnique', 'type', 'fields', 'required', 'isArray', 'validationId'].includes(key)) {
                    return;
                }

                const fieldPath = prefix ? `${prefix}.${key}` : key;
                const value = currentData[key];

                // Check if field is required and empty
                if (fieldDef.required === true) {
                    const isEmpty = value === undefined || 
                                   value === null || 
                                   value === '' || 
                                   (Array.isArray(value) && value.length === 0);
                    
                    if (isEmpty) {
                        // Capitalize field name for display
                        const displayName = key.charAt(0).toUpperCase() + key.slice(1);
                        missingFields.push(displayName);
                    }
                }

                // Recursively check nested object fields
                if (fieldDef.type === 'object' && fieldDef.fields && value && typeof value === 'object') {
                    checkFields(value, fieldDef.fields, fieldPath);
                }

                // Note: We don't validate array items as they're added separately
            });
        };

        checkFields(data, schema);
        return { isValid: missingFields.length === 0, missingFields };
    };

    // Handle saving new record
    const handleSaveRecord = () => {
        if (!collectionData) return;

        // Validate required fields
        const currentSchema = getCurrentSchema();
        const validation = validateRequiredFields(newRecordData, currentSchema);
        
        if (!validation.isValid) {
            toast.error(
                `Please fill in required fields: ${validation.missingFields.join(', ')}`
            );
            return;
        }

        if (navigationPath.length === 0) {
            // Root level - save to main records
            const updatedRecords = [...collectionData.records];

            if (modalMode === 'edit' && editingRecordIndex !== null) {
                // Update existing record - keep existing id and merge new data
                const existingRecord = updatedRecords[editingRecordIndex];
                updatedRecords[editingRecordIndex] = {
                    ...existingRecord,
                    ...newRecordData,
                    id: existingRecord.id // preserve existing ID
                };
            } else {
                // Add new record - backend will add ID
                const newRecord = { ...newRecordData };
                delete newRecord.id;
                updatedRecords.push(newRecord);
            }

            // Call API to update records
            updateCollectionMutation.mutate(
                { records: updatedRecords },
                {
                    onSuccess: () => {
                        toast.success(
                            modalMode === 'edit' ? 'Record updated!' : 'Record added!',
                            { description: 'Your changes have been saved to the collection.' }
                        );
                        setIsAddRecordModalOpen(false);
                        setNewRecordData({});
                        setEditingRecordIndex(null);
                    },
                    onError: (error: any) => {
                        toast.error('Failed to save record', {
                            description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                        });
                    }
                }
            );
        } else {
            // Nested level - adding item to nested array
            const updatedRecords = [...collectionData.records];
            const lastNav = navigationPath[navigationPath.length - 1];

            if (lastNav.recordIndex !== undefined) {
                const record = { ...updatedRecords[lastNav.recordIndex] };

                // Navigate to the nested field
                let current: any = record;
                for (let i = 0; i < lastNav.fieldPath.length - 1; i++) {
                    const key = lastNav.fieldPath[i];
                    current[key] = Array.isArray(current[key]) ? [...current[key]] : { ...current[key] };
                    current = current[key];
                }

                const finalKey = lastNav.fieldPath[lastNav.fieldPath.length - 1];

                // Get existing array or initialize empty array
                const existingArray = Array.isArray(current[finalKey]) ? [...current[finalKey]] : [];

                if (modalMode === 'edit' && editingRecordIndex !== null) {
                    // Update existing item in the array
                    existingArray[editingRecordIndex] = { ...existingArray[editingRecordIndex], ...newRecordData };
                } else {
                    // Add new item to the array
                    existingArray.push(newRecordData);
                }

                current[finalKey] = existingArray;
                updatedRecords[lastNav.recordIndex] = record;
            }

            // Call API to update records
            updateCollectionMutation.mutate(
                { records: updatedRecords },
                {
                    onSuccess: () => {
                        toast.success(
                            modalMode === 'edit' ? 'Item updated!' : 'Item added!',
                            { description: 'Your changes have been saved.' }
                        );
                        setIsAddRecordModalOpen(false);
                        setNewRecordData({});
                        setEditingRecordIndex(null);
                    },
                    onError: (error: any) => {
                        toast.error('Failed to save item', {
                            description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                        });
                    }
                }
            );
        }
    };

    // Schema metadata keys that should never be treated as data fields
    const schemaMetadataKeys = ['isUnique', 'type', 'fields', 'required', 'isArray'];

    // Generate record from schema template
    const generateRecordFromSchema = (schema: any): any => {
        const record: any = {};

        // If the schema has a 'fields' property and looks like a field definition, use fields
        if (schema.fields && typeof schema.fields === 'object' && (schema.type !== undefined || schema.isArray !== undefined)) {
            schema = schema.fields;
        }

        Object.entries(schema).forEach(([key, fieldDef]: [string, any]) => {
            // Only process if this looks like a field definition
            if (!isFieldDefinition(fieldDef)) {
                return;
            }

            if (fieldDef.isArray && fieldDef.fields) {
                record[key] = [];
            } else if (fieldDef.type === 'object' && fieldDef.fields) {
                record[key] = generateRecordFromSchema(fieldDef.fields);
            } else {
                // Set default values based on type
                switch (fieldDef.type) {
                    case 'string':
                    case 'email':
                    case 'image':
                        record[key] = '';
                        break;
                    case 'number':
                    case 'int32':
                    case 'int64':
                    case 'double':
                        record[key] = 0;
                        break;
                    case 'boolean':
                        record[key] = false;
                        break;
                    case 'array':
                        record[key] = [];
                        break;
                    default:
                        record[key] = '';
                }
            }
        });

        return record;
    };

    // Handle deleting a record
    const handleDeleteRecord = (index: number) => {
        setConfirmModal({
            isOpen: true,
            recordIndex: index,
            isNestedDelete: navigationPath.length > 0
        });
    };

    // Confirm and execute delete
    const confirmDelete = () => {
        if (!collectionData || confirmModal.recordIndex === null) return;

        const updatedRecords = [...collectionData.records];

        if (confirmModal.isNestedDelete && navigationPath.length > 0) {
            // Nested deletion - remove item from nested array
            const lastNav = navigationPath[navigationPath.length - 1];

            if (lastNav.recordIndex !== undefined) {
                const record = { ...updatedRecords[lastNav.recordIndex] };

                // Navigate to the nested field
                let current: any = record;
                for (let i = 0; i < lastNav.fieldPath.length - 1; i++) {
                    const key = lastNav.fieldPath[i];
                    current[key] = Array.isArray(current[key]) ? [...current[key]] : { ...current[key] };
                    current = current[key];
                }

                const finalKey = lastNav.fieldPath[lastNav.fieldPath.length - 1];

                // Remove item from the nested array
                if (Array.isArray(current[finalKey])) {
                    current[finalKey] = current[finalKey].filter((_, i) => i !== confirmModal.recordIndex);
                }

                updatedRecords[lastNav.recordIndex] = record;
            }
        } else {
            // Root level deletion - remove from main records
            return updateCollectionMutation.mutate(
                { records: updatedRecords.filter((_, i) => i !== confirmModal.recordIndex) },
                {
                    onSuccess: () => {
                        toast.success('Record deleted!', {
                            description: 'The record has been removed from the collection.'
                        });
                    },
                    onError: (error: any) => {
                        toast.error('Failed to delete record', {
                            description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                        });
                    }
                }
            );
        }

        // Update for nested deletion
        updateCollectionMutation.mutate(
            { records: updatedRecords },
            {
                onSuccess: () => {
                    toast.success(
                        confirmModal.isNestedDelete ? 'Item deleted!' : 'Record deleted!',
                        { description: 'The item has been removed.' }
                    );
                },
                onError: (error: any) => {
                    toast.error('Failed to delete', {
                        description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                    });
                }
            }
        );
    };

    // Navigate into array field
    const navigateToArray = (recordIndex: number, fieldPath: string[], label: string) => {
        setNavigationPath([...navigationPath, { label, recordIndex, fieldPath }]);
        setSearchQuery("");
    };

    // Handle editing object field directly (opens modal with object data)
    const handleEditObjectField = (recordIndex: number, fieldPath: string[], fieldName: string) => {
        if (!collectionData) return;

        // Get the object value from the record
        const record = collectionData.records[recordIndex];
        let objectValue = record;
        for (const key of fieldPath) {
            objectValue = objectValue?.[key];
        }

        // Set the object data for editing
        setNewRecordData(objectValue || {});
        setEditingObjectField({ recordIndex, fieldPath, fieldName });
        setModalMode('edit');
        setIsAddRecordModalOpen(true);
    };

    // Handle saving object field
    const handleSaveObjectField = () => {
        if (!collectionData || !editingObjectField) return;

        // Get the schema for the object field being edited
        let objectSchema = collectionData.schema;
        for (const key of editingObjectField.fieldPath) {
            if (objectSchema[key]) {
                const fieldDef = objectSchema[key];
                if (fieldDef.fields) {
                    objectSchema = fieldDef.fields;
                }
            }
        }

        // Validate required fields
        const validation = validateRequiredFields(newRecordData, objectSchema);
        
        if (!validation.isValid) {
            toast.error('Missing required fields', {
                description: `Please fill in: ${validation.missingFields.join(', ')}`
            });
            return;
        }

        const updatedRecords = [...collectionData.records];
        const record = { ...updatedRecords[editingObjectField.recordIndex] };

        // Navigate to the parent of the object field
        let current: any = record;
        for (let i = 0; i < editingObjectField.fieldPath.length - 1; i++) {
            const key = editingObjectField.fieldPath[i];
            current[key] = { ...current[key] };
            current = current[key];
        }

        // Set the object field value
        const finalKey = editingObjectField.fieldPath[editingObjectField.fieldPath.length - 1];
        current[finalKey] = newRecordData;
        updatedRecords[editingObjectField.recordIndex] = record;

        updateCollectionMutation.mutate(
            { records: updatedRecords },
            {
                onSuccess: () => {
                    toast.success('Object updated!', {
                        description: 'Your changes have been saved.'
                    });
                    setIsAddRecordModalOpen(false);
                    setNewRecordData({});
                    setEditingObjectField(null);
                },
                onError: (error: any) => {
                    toast.error('Failed to save object', {
                        description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                    });
                }
            }
        );
    };

    // Navigate back
    const navigateBack = () => {
        if (navigationPath.length > 0) {
            setNavigationPath(navigationPath.slice(0, -1));
            setSearchQuery("");
            setSelectedRecords([]);
        }
    };

    // Handle select all
    const handleSelectAll = () => {
        if (selectedRecords.length === currentData.length) {
            setSelectedRecords([]);
        } else {
            setSelectedRecords(currentData.map((_, idx) => idx));
        }
    };

    // Handle individual record selection
    const handleSelectRecord = (index: number) => {
        if (selectedRecords.includes(index)) {
            setSelectedRecords(selectedRecords.filter(i => i !== index));
        } else {
            setSelectedRecords([...selectedRecords, index]);
        }
    };

    // Handle bulk delete
    const handleBulkDelete = () => {
        setBulkDeleteModal(true);
    };

    // Confirm bulk delete
    const confirmBulkDelete = () => {
        if (!collectionData || selectedRecords.length === 0) return;

        const updatedRecords = collectionData.records.filter(
            (_, idx) => !selectedRecords.includes(idx)
        );

        updateCollectionMutation.mutate(
            { records: updatedRecords },
            {
                onSuccess: () => {
                    toast.success('Records deleted!', {
                        description: `${selectedRecords.length} record(s) have been removed.`
                    });
                    setSelectedRecords([]);
                    setBulkDeleteModal(false);
                },
                onError: (error: any) => {
                    toast.error('Failed to delete records', {
                        description: error.response?.data?.error || error.response?.data?.message || error.message || 'Please try again.'
                    });
                    setBulkDeleteModal(false);
                }
            }
        );
    };

    // Filter records based on search
    const currentData = getCurrentData();
    const currentSchema = getCurrentSchema();
    const filteredRecords = currentData.filter(record => {
        const flatRecord = flattenObject(record, currentSchema);
        return Object.values(flatRecord).some(value => {
            const displayValue =
                typeof value === 'object' && value !== null && 'display' in value
                    ? (value as { display: unknown }).display
                    : value;
            return String(displayValue).toLowerCase().includes(searchQuery.toLowerCase());
        });
    });

    // Show loading during SSR and initial hydration
    if (!mounted || isLoading) {
        return (
            <DashboardLayout>
                <div className="p-6">
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="text-xs text-gray-500">Loading collection...</p>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            {error ? (
                <div className="p-6">
                    <div className="bg-white border border-red-200 rounded p-12 text-center">
                        <p className="text-xs text-red-600 mb-3">
                            {error instanceof Error ? error.message : 'Failed to load collection'}
                        </p>
                        <button
                            onClick={() => router.push('/dashboard/apps/cms')}
                            className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors"
                        >
                            Back to Collections
                        </button>
                    </div>
                </div>
            ) : !collectionData ? (
                <div className="p-6">
                    <div className="bg-white border border-gray-200 rounded p-12 text-center">
                        <p className="text-xs text-gray-500">Collection not found</p>
                    </div>
                </div>
            ) : (
                <div className="p-6 max-w-full overflow-x-hidden">
                    {/* Header */}
                    <div className="mb-6">
                        <div className="flex items-center gap-3 mb-4">
                            <button
                                onClick={() => navigationPath.length > 0 ? navigateBack() : router.push("/dashboard/apps/cms")}
                                className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors"
                            >
                                <FiArrowLeft className="text-sm" />
                            </button>
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <h1 className="text-xl font-semibold text-gray-900">{collectionData.name}</h1>
                                    {navigationPath.length === 0 && collectionData.tags && collectionData.tags.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                            {collectionData.tags.map((tag, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded"
                                                >
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {navigationPath.length === 0 ? (
                                    <p className="text-xs text-gray-500">{collectionData.description}</p>
                                ) : (
                                    <div className="flex items-center gap-1 text-xs text-gray-500">
                                        <button
                                            onClick={() => setNavigationPath([])}
                                            className="hover:text-gray-700 hover:underline"
                                        >
                                            All Records
                                        </button>
                                        {navigationPath.map((nav, idx) => (
                                            <div key={idx} className="flex items-center gap-1">
                                                <FiChevronRight className="text-xs text-gray-400" />
                                                <button
                                                    onClick={() => setNavigationPath(navigationPath.slice(0, idx + 1))}
                                                    className={`hover:text-gray-700 ${idx === navigationPath.length - 1 ? 'font-medium text-gray-700' : 'hover:underline'}`}
                                                >
                                                    {nav.label}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={handleOpenAddRecord}
                                className="px-2.5 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
                            >
                                <FiPlus className="text-xs" />
                                Add Record
                            </button>
                        </div>

                        {/* Bulk Actions Bar */}
                        {selectedRecords.length > 0 && (
                            <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded flex items-center justify-between">
                                <span className="text-xs text-blue-900 font-medium">
                                    {selectedRecords.length} record(s) selected
                                </span>
                                <button
                                    onClick={handleBulkDelete}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                                >
                                    Delete Selected
                                </button>
                            </div>
                        )}

                        {/* Search */}
                        <div className="flex items-center gap-2">
                            <div className="flex-1 relative">
                                <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                                <input
                                    type="text"
                                    placeholder="Search records..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full text-black pl-9 pr-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Records Table */}
                    {filteredRecords.length === 0 ? (
                        <div className="bg-white border border-gray-200 rounded p-12 text-center">
                            <p className="text-xs text-gray-500">No records found</p>
                            <button
                                onClick={handleOpenAddRecord}
                                className="mt-3 px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Add First Record
                            </button>
                        </div>
                    ) : (
                        <div className="bg-white border border-gray-200 rounded overflow-hidden">
                            <div className="overflow-x-auto w-full" style={{ maxWidth: '100%' }}>
                                <DndContext
                                    sensors={sensors}
                                    collisionDetection={closestCenter}
                                    onDragEnd={handleDragEnd}
                                    modifiers={[restrictToVerticalAxis]}
                                >
                                    <table className="w-full text-xs" style={{ minWidth: 'max-content' }}>
                                        <thead>
                                            <tr className="bg-gray-50 border-b border-gray-200">
                                                <th className="py-2.5 px-2 text-xs font-medium text-gray-600 w-[30px]">
                                                    {/* Drag handle column */}
                                                </th>
                                                <th className="py-2.5 px-4 text-xs font-medium text-gray-600 w-[40px]">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedRecords.length === currentData.length && currentData.length > 0}
                                                        onChange={handleSelectAll}
                                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                                    />
                                                </th>
                                                <th className="text-left py-2.5 px-4 text-xs font-medium text-gray-600 min-w-[140px] whitespace-nowrap">
                                                    id
                                                </th>
                                                {columns.filter(col => col !== 'id').map((column) => (
                                                    <th key={column} className="text-left py-2.5 px-4 text-xs font-medium text-gray-600 min-w-[120px] whitespace-nowrap">
                                                        {column}
                                                    </th>
                                                ))}
                                                <th className="sticky right-0 bg-gray-50 text-right py-2.5 px-4 text-xs font-medium text-gray-600 min-w-[120px] whitespace-nowrap border-l border-gray-200">Actions</th>
                                            </tr>
                                        </thead>
                                        <SortableContext
                                            items={filteredRecords.map((_, idx) => `record-${currentData.indexOf(filteredRecords[idx])}`)} strategy={verticalListSortingStrategy}
                                        >
                                            <tbody>
                                                {filteredRecords.map((record, index) => {
                                                    const actualIndex = currentData.indexOf(record);
                                                    return (
                                                        <SortableRow
                                                            key={`record-${actualIndex}`}
                                                            id={`record-${actualIndex}`}
                                                            record={record}
                                                            actualIndex={actualIndex}
                                                            columns={columns}
                                                            selectedRecords={selectedRecords}
                                                            handleSelectRecord={handleSelectRecord}
                                                            handleCopyId={handleCopyId}
                                                            copiedId={copiedId}
                                                            navigateToArray={navigateToArray}
                                                            handleEditObjectField={handleEditObjectField}
                                                            handleOpenEditRecord={handleOpenEditRecord}
                                                            handleDeleteRecord={handleDeleteRecord}
                                                            flattenObject={flattenObject}
                                                            currentSchema={getCurrentSchema()}
                                                            isLastRow={index === filteredRecords.length - 1}
                                                        />
                                                    );
                                                })}
                                            </tbody>
                                        </SortableContext>
                                    </table>
                                </DndContext>
                            </div>
                        </div>
                    )}

                    {/* Record Count */}
                    <div className="mt-4 text-xs text-gray-500">
                        Showing {filteredRecords.length} of {currentData.length} {navigationPath.length > 0 ? 'items' : 'records'}
                    </div>

                    {/* Add/Edit Record Modal */}
                    <AddRecordModal
                        isOpen={isAddRecordModalOpen}
                        onClose={() => {
                            setIsAddRecordModalOpen(false);
                            setNewRecordData({});
                            setEditingRecordIndex(null);
                            setEditingObjectField(null);
                        }}
                        navigationPath={navigationPath}
                        currentSchema={editingObjectField
                            ? (() => {
                                // Get the schema for the object field being edited
                                let schema = collectionData?.schema;
                                for (const key of editingObjectField.fieldPath) {
                                    if (schema?.[key]?.fields) {
                                        schema = schema[key].fields;
                                    }
                                }
                                return schema || {};
                            })()
                            : getCurrentSchema()
                        }
                        newRecordData={newRecordData}
                        onInputChange={handleInputChange}
                        onSave={editingObjectField ? handleSaveObjectField : handleSaveRecord}
                        mode={modalMode}
                        editingObjectFieldName={editingObjectField?.fieldName}
                    />

                    {/* Confirm Delete Modal */}
                    <ConfirmModal
                        isOpen={confirmModal.isOpen}
                        onClose={() => setConfirmModal({ isOpen: false, recordIndex: null, isNestedDelete: false })}
                        onConfirm={confirmDelete}
                        title="Delete Record"
                        message={`Are you sure you want to delete this ${navigationPath.length > 0 ? 'item' : 'record'}? This action cannot be undone.`}
                        confirmText="Delete"
                        cancelText="Cancel"
                        type="danger"
                    />

                    {/* Bulk Delete Confirmation Modal */}
                    <ConfirmModal
                        isOpen={bulkDeleteModal}
                        onClose={() => setBulkDeleteModal(false)}
                        onConfirm={confirmBulkDelete}
                        title="Delete Multiple Records"
                        message={`Are you sure you want to delete ${selectedRecords.length} selected record(s)? This action cannot be undone.`}
                        confirmText="Delete All"
                        cancelText="Cancel"
                        type="danger"
                    />
                </div>
            )}
        </DashboardLayout>
    );
}

// Sortable Row Component
interface SortableRowProps {
    id: string;
    record: any;
    actualIndex: number;
    columns: string[];
    selectedRecords: number[];
    handleSelectRecord: (index: number) => void;
    handleCopyId: (id: string) => void;
    copiedId: string | null;
    navigateToArray: (recordIndex: number, fieldPath: string[], label: string) => void;
    handleEditObjectField: (recordIndex: number, fieldPath: string[], fieldName: string) => void;
    handleOpenEditRecord: (record: any, index: number) => void;
    handleDeleteRecord: (index: number) => void;
    flattenObject: (obj: any, schema: any, prefix?: string, recordIndex?: number, parentPath?: string[]) => any;
    currentSchema: any;
    isLastRow: boolean;
}

function SortableRow({
    id,
    record,
    actualIndex,
    columns,
    selectedRecords,
    handleSelectRecord,
    handleCopyId,
    copiedId,
    navigateToArray,
    handleEditObjectField,
    handleOpenEditRecord,
    handleDeleteRecord,
    flattenObject,
    currentSchema,
    isLastRow,
}: SortableRowProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    const flatRecord = flattenObject(record, currentSchema, '', actualIndex);
    const recordId = record.id || flatRecord.id || '';

    return (
        <tr
            ref={setNodeRef}
            style={style}
            className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${isLastRow ? 'border-b-0' : ''
                } ${selectedRecords.includes(actualIndex) ? 'bg-blue-50' : ''} ${isDragging ? 'bg-blue-100' : ''}`}
        >
            {/* Drag Handle Column */}
            <td className="px-2 py-2.5 w-[30px]">
                <div
                    {...attributes}
                    {...listeners}
                    className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 transition-colors"
                >
                    <MdDragIndicator className="text-lg" />
                </div>
            </td>

            {/* Checkbox Column */}
            <td className="px-4 py-2.5 w-[40px]">
                <input
                    type="checkbox"
                    checked={selectedRecords.includes(actualIndex)}
                    onChange={() => handleSelectRecord(actualIndex)}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                />
            </td>

            {/* ID Column */}
            <td className="px-4 py-2.5 min-w-[140px]">
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 font-mono">
                        {recordId ? recordId.substring(0, 10) + '...' : '-'}
                    </span>
                    {recordId && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                handleCopyId(recordId);
                            }}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                            title="Copy ID"
                        >
                            {copiedId === recordId ? (
                                <FiCheck className="text-green-500" />
                            ) : (
                                <FiCopy />
                            )}
                        </button>
                    )}
                </div>
            </td>

            {/* Data Columns */}
            {columns.filter(col => col !== 'id').map((column) => {
                const cellValue = flatRecord[column];
                const isArrayCell = typeof cellValue === 'object' && cellValue?.isArray;
                const isObjectCell = typeof cellValue === 'object' && cellValue?.isObject;

                return (
                    <td key={column} className="px-4 py-2.5 min-w-[120px]">
                        {isArrayCell ? (
                            <button
                                onClick={() => navigateToArray(
                                    cellValue.recordIndex,
                                    cellValue.fieldPath,
                                    `${column} (${cellValue.count} items)`
                                )}
                                className="text-xs text-blue-600 hover:underline whitespace-nowrap"
                            >
                                {cellValue.display}
                            </button>
                        ) : isObjectCell ? (
                            <button
                                onClick={() => handleEditObjectField(
                                    cellValue.recordIndex,
                                    cellValue.fieldPath,
                                    column
                                )}
                                className="text-xs text-purple-600 hover:underline whitespace-nowrap"
                            >
                                {cellValue.display}
                            </button>
                        ) : (
                            <span className="text-xs text-gray-600 whitespace-nowrap">
                                {typeof cellValue === 'boolean'
                                    ? (cellValue ? 'true' : 'false')
                                    : (cellValue ?? '-')
                                }
                            </span>
                        )}
                    </td>
                );
            })}

            {/* Actions Column */}
            <td className="sticky right-0 bg-white py-3 px-4 border-l border-gray-200">
                <div className="flex items-center justify-end gap-3">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditRecord(record, actualIndex);
                        }}
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Edit
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRecord(actualIndex);
                        }}
                        className="text-xs text-red-600 hover:underline"
                    >
                        Delete
                    </button>
                </div>
            </td>
        </tr>
    );
}