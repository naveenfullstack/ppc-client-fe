import {
    HiOutlineCreditCard as CreditCardIcon,
    HiOutlineCurrencyDollar as CurrencyDollarIcon,
    HiOutlineStar as StarIcon,
    HiOutlineTrash as TrashIcon,
    HiOutlineXMark as XMarkIcon
} from 'react-icons/hi2';

interface PaymentMethod {
    id: string;
    type: string;
    last4: string;
    expiry: string;
    isDefault: boolean;
    isSecondary: boolean;
}

interface ManagePaymentModalProps {
    isOpen: boolean;
    paymentMethods: PaymentMethod[];
    onSetDefault: (methodId: string) => void;
    onSetSecondary: (methodId: string) => void;
    onDelete: (methodId: string) => void;
    onAddNew: () => void;
    onClose: () => void;
}

export default function ManagePaymentModal({
    isOpen,
    paymentMethods,
    onSetDefault,
    onSetSecondary,
    onDelete,
    onAddNew,
    onClose
}: ManagePaymentModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 max-[420px]:p-0">
            <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-auto max-h-[90vh] overflow-y-auto max-[420px]:h-full max-[420px]:max-w-full max-[420px]:max-h-full max-[420px]:rounded-none">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Manage Payment Methods</h3>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        <XMarkIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-3 mb-4">
                    {paymentMethods.map((method) => (
                        <div key={method.id} className="border border-gray-200 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1">
                                    {method.type === 'Account Credits' ? (
                                        <div className="w-10 h-10 bg-blue-50 rounded flex items-center justify-center flex-shrink-0">
                                            <CurrencyDollarIcon className="w-6 h-6 text-primary" />
                                        </div>
                                    ) : (
                                        <div className="w-10 h-10 bg-gray-50 rounded flex items-center justify-center flex-shrink-0">
                                            <CreditCardIcon className="w-6 h-6 text-gray-600" />
                                        </div>
                                    )}
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-medium text-gray-900">
                                                {method.type === 'Account Credits' ? 'Account Credits' : `${method.type} •••• ${method.last4}`}
                                            </p>
                                            {method.isDefault && (
                                                <span className="text-xs font-medium text-primary bg-blue-50 px-2 py-0.5 rounded">Default</span>
                                            )}
                                            {method.isSecondary && (
                                                <span className="text-xs font-medium text-gray-600 bg-gray-50 px-2 py-0.5 rounded">Secondary</span>
                                            )}
                                        </div>
                                        {method.expiry && (
                                            <p className="text-xs text-gray-500">Expires {method.expiry}</p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    {/* Show "Set as Default" for non-default items */}
                                    {!method.isDefault && (
                                        <button
                                            onClick={() => onSetDefault(method.id)}
                                            className="p-1.5 text-primary hover:bg-blue-50 rounded transition-colors"
                                            title="Set as Default"
                                        >
                                            <StarIcon className="w-4 h-4" />
                                        </button>
                                    )}
                                    {/* Show "Set as Secondary" only for credit cards (not Account Credits) when not secondary */}
                                    {!method.isSecondary && method.id !== '0' && (
                                        <button
                                            onClick={() => onSetSecondary(method.id)}
                                            className="p-1.5 text-gray-400 hover:bg-gray-50 rounded transition-colors"
                                            title="Set as Secondary"
                                        >
                                            <StarIcon className="w-4 h-4" />
                                        </button>
                                    )}
                                    {/* Delete button for credit cards only */}
                                    {method.id !== '0' && (
                                        <button
                                            onClick={() => onDelete(method.id)}
                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                            title="Remove"
                                        >
                                            <TrashIcon className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <button
                    onClick={onAddNew}
                    className="w-full py-2 text-sm font-medium text-primary border border-primary rounded hover:bg-primary hover:text-white transition-colors mb-3"
                >
                    + Add New Payment Method
                </button>

                <button
                    onClick={onClose}
                    className="w-full py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                >
                    Close
                </button>
            </div>
        </div>
    );
}
