import { useState, useEffect } from 'react';
import { FiChevronRight, FiArrowLeft, FiPlus } from 'react-icons/fi';

interface AddRecordModalProps {
    isOpen: boolean;
    onClose: () => void;
    navigationPath: { label: string; recordIndex?: number; fieldPath: string[] }[];
    currentSchema: any;
    newRecordData: any;
    onInputChange: (field: string, value: any) => void;
    onSave: () => void;
    mode?: 'add' | 'edit';
    editingObjectFieldName?: string;
}

export default function AddRecordModal({
    isOpen,
    onClose,
    navigationPath,
    currentSchema,
    newRecordData,
    onInputChange,
    onSave,
    mode = 'add',
    editingObjectFieldName
}: AddRecordModalProps) {
    const [modalNavigationPath, setModalNavigationPath] = useState<string[]>([]);
    const [currentData, setCurrentData] = useState<any>(newRecordData);

    // Reset modal state when it opens or newRecordData changes
    useEffect(() => {
        if (isOpen) {
            setModalNavigationPath([]);
            setCurrentData(newRecordData);
        }
    }, [isOpen, newRecordData]);

    if (!isOpen) return null;

    // Capitalize first letter of field name
    const capitalizeFieldName = (key: string) => {
        return key.charAt(0).toUpperCase() + key.slice(1);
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

    // Set nested value in object using path array
    const setNestedValue = (obj: any, path: string[], value: any): any => {
        if (path.length === 0) return value;
        
        const newObj = { ...obj };
        let current = newObj;
        
        for (let i = 0; i < path.length - 1; i++) {
            const key = path[i];
            if (!current[key]) {
                current[key] = {};
            } else {
                current[key] = Array.isArray(current[key]) ? [...current[key]] : { ...current[key] };
            }
            current = current[key];
        }
        
        current[path[path.length - 1]] = value;
        return newObj;
    };

    // Get current schema based on modal navigation
    const getCurrentModalSchema = (): any => {
        let schema = currentSchema;
        
        for (const fieldName of modalNavigationPath) {
            if (schema[fieldName]) {
                const fieldDef = schema[fieldName];
                // For arrays, get the fields inside the array definition
                if (fieldDef.isArray && fieldDef.fields) {
                    schema = fieldDef.fields;
                } else if (fieldDef.type === 'array' && fieldDef.fields) {
                    schema = fieldDef.fields;
                } else if (fieldDef.fields) {
                    schema = fieldDef.fields;
                }
            }
        }
        
        // If schema still has schema metadata fields (isArray, type, fields, required),
        // extract the actual fields from the 'fields' property
        if (schema.fields && (schema.isArray !== undefined || schema.type !== undefined)) {
            schema = schema.fields;
        }
        
        return schema;
    };

    // Get current data based on modal navigation
    const getCurrentModalData = (): any => {
        if (modalNavigationPath.length === 0) {
            return currentData;
        }
        
        return getNestedValue(currentData, modalNavigationPath) || {};
    };

    // Navigate into an array field
    const navigateIntoArray = (fieldName: string) => {
        setModalNavigationPath([...modalNavigationPath, fieldName]);
    };

    // Navigate back in modal
    const navigateBackInModal = () => {
        if (modalNavigationPath.length > 0) {
            setModalNavigationPath(modalNavigationPath.slice(0, -1));
        }
    };

    // Handle input change for current level
    const handleLocalInputChange = (field: string, value: any) => {
        const fullPath = [...modalNavigationPath, field];
        const updatedData = setNestedValue(currentData, fullPath, value);
        setCurrentData(updatedData);
        onInputChange(fullPath[0], updatedData[fullPath[0]]);
    };

    // Add item to current array
    const handleAddArrayItem = () => {
        const currentLevelData = getCurrentModalData();
        const currentLevelSchema = getCurrentModalSchema();
        
        // Generate a new item based on schema
        const newItem = generateItemFromSchema(currentLevelSchema);
        
        // Get the parent array
        const parentPath = modalNavigationPath.slice(0, -1);
        const arrayFieldName = modalNavigationPath[modalNavigationPath.length - 1];
        const parentData = parentPath.length > 0 ? getNestedValue(currentData, parentPath) : currentData;
        
        // Ensure array exists
        if (!parentData[arrayFieldName]) {
            parentData[arrayFieldName] = [];
        }
        
        // Add new item
        const updatedArray = [...parentData[arrayFieldName], newItem];
        const fullPath = [...parentPath, arrayFieldName];
        const updatedData = setNestedValue(currentData, fullPath, updatedArray);
        
        setCurrentData(updatedData);
        onInputChange(fullPath[0], updatedData[fullPath[0]]);
    };

    // Schema metadata keys that should never be treated as data fields
    const schemaMetadataKeys = ['isUnique', 'type', 'fields', 'required', 'isArray'];

    // Generate item from schema
    const generateItemFromSchema = (schema: any): any => {
        const item: any = {};
        
        // If the schema has a 'fields' property and looks like a field definition, use fields
        if (schema.fields && typeof schema.fields === 'object' && (schema.type !== undefined || schema.isArray !== undefined)) {
            schema = schema.fields;
        }
        
        Object.entries(schema).forEach(([key, fieldDef]: [string, any]) => {
            // Skip schema metadata keys
            if (schemaMetadataKeys.includes(key)) {
                return;
            }
            
            if (fieldDef.isArray && fieldDef.fields) {
                item[key] = [];
            } else if (fieldDef.type === 'object' && fieldDef.fields) {
                item[key] = generateItemFromSchema(fieldDef.fields);
            } else {
                // Set default values based on type
                switch (fieldDef.type) {
                    case 'string':
                    case 'email':
                        item[key] = '';
                        break;
                    case 'number':
                    case 'int32':
                    case 'int64':
                    case 'double':
                        item[key] = 0;
                        break;
                    case 'boolean':
                        item[key] = false;
                        break;
                    case 'array':
                        item[key] = [];
                        break;
                    default:
                        item[key] = '';
                }
            }
        });
        
        return item;
    };

    // Get array items for display
    const getArrayItems = (): any[] => {
        const data = getCurrentModalData();
        return Array.isArray(data) ? data : [];
    };

    // Check if current navigation is inside an array
    const isInsideArray = (): boolean => {
        if (modalNavigationPath.length === 0) return false;
        
        let schema = currentSchema;
        for (const fieldName of modalNavigationPath) {
            const fieldDef = schema[fieldName];
            if (fieldDef?.isArray) {
                return true;
            }
            if (fieldDef?.fields) {
                schema = fieldDef.fields;
            }
        }
        
        return false;
    };

    // Render form field based on schema definition
    const renderFormField = (key: string, fieldDef: any) => {
        const displayName = capitalizeFieldName(key);
        const currentLevelData = getCurrentModalData();
        
        // Check if this is an object field first (type === 'object' with fields)
        const isObjectField = fieldDef?.type === 'object' && fieldDef?.fields && !fieldDef?.isArray;
        
        // Check if this is an array field - handle multiple schema formats
        const isArrayField = !isObjectField && (
                           fieldDef?.isArray || 
                           fieldDef?.type === 'array' || 
                           Array.isArray(fieldDef));
        
        if (isArrayField) {
            // Show array fields as non-editable informational text
            // Users must navigate into the array from the table to add items
            return (
                <div key={key} className="space-y-1">
                    <label className="block text-xs font-medium text-gray-700">
                        {displayName}
                    </label>
                    <div className="px-3 py-2 text-xs text-blue-600 italic bg-blue-50 border border-blue-200 rounded">
                        [Array - will be empty initially, add items from table view]
                    </div>
                </div>
            );
        }

        // Handle object types (but not arrays)
        if (isObjectField) {
            // Ensure the object exists in current data
            if (!currentLevelData[key]) {
                handleLocalInputChange(key, {});
            }
            
            const objectValue = currentLevelData[key] || {};
            
            return (
                <div key={key} className="space-y-3">
                    <div className="flex items-center gap-2">
                        <label className="block text-xs font-medium text-gray-700">
                            {displayName}
                        </label>
                        <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">Object</span>
                    </div>
                    <div className="space-y-2 pl-3 border-l-2 border-gray-200">
                        {Object.entries(fieldDef.fields).map(([nestedKey, nestedFieldDef]: [string, any]) => {
                            const nestedDisplayName = capitalizeFieldName(nestedKey);
                            const nestedInputType = 
                                nestedFieldDef?.type === 'number' || 
                                nestedFieldDef?.type === 'int32' || 
                                nestedFieldDef?.type === 'int64' || 
                                nestedFieldDef?.type === 'double' ? 'number' : 
                                nestedFieldDef?.type === 'email' ? 'email' :
                                nestedFieldDef?.type === 'boolean' ? 'checkbox' : 'text';
                            
                            if (nestedFieldDef?.type === 'boolean') {
                                return (
                                    <div key={nestedKey} className="space-y-1">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={objectValue[nestedKey] === true}
                                                onChange={(e) => {
                                                    const updatedObject = { ...objectValue, [nestedKey]: e.target.checked };
                                                    handleLocalInputChange(key, updatedObject);
                                                }}
                                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-xs font-medium text-gray-700">{nestedDisplayName}</span>
                                        </label>
                                    </div>
                                );
                            }
                            
                            return (
                                <div key={nestedKey} className="space-y-1">
                                    <label className="block text-xs font-medium text-gray-700">
                                        {nestedDisplayName}
                                    </label>
                                    <input
                                        type={nestedInputType}
                                        value={objectValue[nestedKey] || ''}
                                        onChange={(e) => {
                                            const value = nestedInputType === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
                                            const updatedObject = { ...objectValue, [nestedKey]: value };
                                            handleLocalInputChange(key, updatedObject);
                                        }}
                                        placeholder={`Enter ${nestedDisplayName.toLowerCase()}`}
                                        className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            );
        }

        // Regular input fields
        const inputType = fieldDef?.type === 'number' || fieldDef?.type === 'int32' || fieldDef?.type === 'int64' || fieldDef?.type === 'double' ? 'number' : 
                         fieldDef?.type === 'email' ? 'email' :
                         fieldDef?.type === 'boolean' ? 'checkbox' : 'text';

        // Handle boolean fields differently
        if (fieldDef?.type === 'boolean') {
            return (
                <div key={key} className="space-y-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={currentLevelData[key] === true}
                            onChange={(e) => handleLocalInputChange(key, e.target.checked)}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-xs font-medium text-gray-700">{displayName}</span>
                    </label>
                </div>
            );
        }

        return (
            <div key={key} className="space-y-1">
                <label className="block text-xs font-medium text-gray-700">
                    {displayName}
                </label>
                <input
                    type={inputType}
                    value={currentLevelData[key] || ''}
                    onChange={(e) => handleLocalInputChange(key, inputType === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
                    placeholder={`Enter ${displayName.toLowerCase()}`}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
        );
    };

    const modalSchema = getCurrentModalSchema();
    const arrayItems = isInsideArray() ? getArrayItems() : [];

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
                {/* Modal Header */}
                <div className="px-4 py-3 border-b border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                        <h2 className="text-sm font-semibold text-gray-900">
                            {editingObjectFieldName 
                                ? `Edit ${capitalizeFieldName(editingObjectFieldName)}` 
                                : `${mode === 'edit' ? 'Edit' : 'Add New'} Record`
                            }
                        </h2>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    
                    {/* Navigation Breadcrumb */}
                    {modalNavigationPath.length > 0 && (
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                            <button
                                onClick={() => setModalNavigationPath([])}
                                className="hover:text-gray-700 hover:underline"
                            >
                                Root
                            </button>
                            {modalNavigationPath.map((field, idx) => (
                                <div key={idx} className="flex items-center gap-1">
                                    <FiChevronRight className="text-xs text-gray-400" />
                                    <button
                                        onClick={() => setModalNavigationPath(modalNavigationPath.slice(0, idx + 1))}
                                        className={`hover:text-gray-700 ${idx === modalNavigationPath.length - 1 ? 'font-medium text-gray-700' : 'hover:underline'}`}
                                    >
                                        {capitalizeFieldName(field)}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Modal Body */}
                <div className="px-4 py-4 overflow-y-auto flex-1">
                    {modalNavigationPath.length > 0 && (
                        <button
                            onClick={navigateBackInModal}
                            className="mb-3 px-2 py-1 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition-colors flex items-center gap-1"
                        >
                            <FiArrowLeft className="text-xs" />
                            Back
                        </button>
                    )}
                    
                    {isInsideArray() ? (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                                <div>
                                    <p className="text-xs font-medium text-gray-900">
                                        {capitalizeFieldName(modalNavigationPath[modalNavigationPath.length - 1])} Array
                                    </p>
                                    <p className="text-[11px] text-gray-500 mt-0.5">
                                        {arrayItems.length} item{arrayItems.length !== 1 ? 's' : ''}
                                    </p>
                                </div>
                                <button
                                    onClick={handleAddArrayItem}
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors flex items-center gap-1"
                                >
                                    <FiPlus className="text-xs" />
                                    Add Item
                                </button>
                            </div>
                            
                            {arrayItems.length === 0 ? (
                                <div className="text-center py-12 border border-dashed border-gray-300 rounded bg-gray-50">
                                    <svg className="w-10 h-10 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                    </svg>
                                    <p className="text-xs text-gray-600 font-medium mb-1">No items yet</p>
                                    <p className="text-[11px] text-gray-500">Click "Add Item" to create your first entry</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {arrayItems.map((item, idx) => (
                                        <div key={idx} className="p-3 border border-gray-200 rounded hover:border-gray-300 hover:shadow-sm transition-all">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-xs font-medium text-gray-700">
                                                    Item {idx + 1}
                                                </div>
                                            </div>
                                            <div className="text-xs text-gray-600 space-y-1">
                                                {Object.entries(item).map(([key, value]) => (
                                                    <div key={key} className="flex gap-2">
                                                        <span className="font-medium text-gray-700 min-w-[80px]">{capitalizeFieldName(key)}:</span>
                                                        <span className="text-gray-600">
                                                            {Array.isArray(value) ? `[${value.length} items]` : 
                                                             typeof value === 'object' && value !== null ? '[Object]' : 
                                                             value === '' ? <span className="italic text-gray-400">empty</span> :
                                                             String(value)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {Object.entries(modalSchema)
                                .filter(([key]) => !schemaMetadataKeys.includes(key))
                                .map(([key, fieldDef]) =>
                                    renderFormField(key, fieldDef)
                                )}
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-2">
                    <button
                        onClick={onClose}
                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={() => {
                            onSave();
                            setModalNavigationPath([]);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors"
                    >
                        {mode === 'edit' ? 'Update' : 'Save'} Record
                    </button>
                </div>
            </div>
        </div>
    );
}
