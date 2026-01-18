interface AddRecordModalProps {
    isOpen: boolean;
    onClose: () => void;
    navigationPath: { label: string; recordIndex?: number; fieldPath: string[] }[];
    currentSchema: any;
    newRecordData: any;
    onInputChange: (field: string, value: any) => void;
    onSave: () => void;
    mode?: 'add' | 'edit';
}

export default function AddRecordModal({
    isOpen,
    onClose,
    navigationPath,
    currentSchema,
    newRecordData,
    onInputChange,
    onSave,
    mode = 'add'
}: AddRecordModalProps) {
    if (!isOpen) return null;

    // Capitalize first letter of field name
    const capitalizeFieldName = (key: string) => {
        return key.charAt(0).toUpperCase() + key.slice(1);
    };

    // Render form field based on value type
    const renderFormField = (key: string, value: any) => {
        const displayName = capitalizeFieldName(key);
        
        if (Array.isArray(value)) {
            return (
                <div key={key} className="text-xs text-gray-500 italic">
                    {displayName}: [Array - will be empty initially]
                </div>
            );
        }

        return (
            <div key={key} className="space-y-1">
                <label className="block text-xs font-medium text-gray-700">
                    {displayName}
                </label>
                <input
                    type="text"
                    value={newRecordData[key] || ''}
                    onChange={(e) => onInputChange(key, e.target.value)}
                    placeholder={`Enter ${displayName.toLowerCase()}`}
                    className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
            </div>
        );
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
                {/* Modal Header */}
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-gray-900">
                        {mode === 'edit' ? 'Edit' : 'Add New'} {navigationPath.length > 0 ? 'Item' : 'Record'}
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

                {/* Modal Body */}
                <div className="px-4 py-4 overflow-y-auto flex-1">
                    <div className="space-y-3">
                        {Object.entries(currentSchema).map(([key, value]) =>
                            renderFormField(key, value)
                        )}
                    </div>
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
                        onClick={onSave}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors"
                    >
                        {mode === 'edit' ? 'Update' : 'Save'} Record
                    </button>
                </div>
            </div>
        </div>
    );
}
