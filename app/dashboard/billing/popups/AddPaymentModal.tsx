import {
    HiOutlineCreditCard as CreditCardIcon,
    HiOutlineExclamationCircle as ExclamationCircleIcon,
    HiOutlineXMark as XMarkIcon
} from 'react-icons/hi2';

interface AddPaymentModalProps {
    isOpen: boolean;
    openedFromManage: boolean;
    newPaymentMethod: {
        cardNumber: string;
        cardholderName: string;
        expiryMonth: string;
        expiryYear: string;
        cvv: string;
        setAsDefault: boolean;
    };
    onPaymentMethodChange: (method: any) => void;
    onAddPayment: () => void;
    onClose: () => void;
    onBackToManage: () => void;
    formatCardNumber: (value: string) => string;
}

export default function AddPaymentModal({
    isOpen,
    openedFromManage,
    newPaymentMethod,
    onPaymentMethodChange,
    onAddPayment,
    onClose,
    onBackToManage,
    formatCardNumber
}: AddPaymentModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 max-[420px]:p-0">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto max-[420px]:h-full max-[420px]:max-w-full max-[420px]:max-h-full max-[420px]:rounded-none">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-gray-900">Add Payment Method</h3>
                    {openedFromManage && (
                        <button
                            onClick={onBackToManage}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    )}
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Card Number
                    </label>
                    <div className="relative">
                        <CreditCardIcon className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            value={newPaymentMethod.cardNumber}
                            onChange={(e) => onPaymentMethodChange({ ...newPaymentMethod, cardNumber: formatCardNumber(e.target.value) })}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="1234 5678 9012 3456"
                            maxLength={19}
                        />
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Cardholder Name
                    </label>
                    <input
                        type="text"
                        value={newPaymentMethod.cardholderName}
                        onChange={(e) => onPaymentMethodChange({ ...newPaymentMethod, cardholderName: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="John Doe"
                    />
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Date
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newPaymentMethod.expiryMonth}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '');
                                if (val.length <= 2 && (val === '' || parseInt(val) <= 12)) {
                                    onPaymentMethodChange({ ...newPaymentMethod, expiryMonth: val });
                                }
                            }}
                            className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                            placeholder="MM"
                            maxLength={2}
                        />
                        <span className="flex items-center text-gray-500 text-lg">/</span>
                        <input
                            type="text"
                            value={newPaymentMethod.expiryYear}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '');
                                if (val.length <= 2) {
                                    onPaymentMethodChange({ ...newPaymentMethod, expiryYear: val });
                                }
                            }}
                            className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                            placeholder="YY"
                            maxLength={2}
                        />
                    </div>
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        CVV
                    </label>
                    <input
                        type="text"
                        value={newPaymentMethod.cvv}
                        onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            if (val.length <= 4) {
                                onPaymentMethodChange({ ...newPaymentMethod, cvv: val });
                            }
                        }}
                        className="w-24 px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary text-center"
                        placeholder="123"
                        maxLength={4}
                    />
                </div>

                <div className="mb-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={newPaymentMethod.setAsDefault}
                            onChange={(e) => onPaymentMethodChange({ ...newPaymentMethod, setAsDefault: e.target.checked })}
                            className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                        />
                        <div className="flex-1">
                            <p className="text-sm text-gray-900">Set as default payment method</p>
                            <p className="text-xs text-gray-500">Use this card for future payments</p>
                        </div>
                    </label>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-4">
                    <div className="flex items-start gap-2">
                        <ExclamationCircleIcon className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="text-xs text-gray-600">
                                Your payment information is encrypted and secure via 2Checkout sandbox. We never store your CVV.
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Merchant Code: {process.env.NEXT_PUBLIC_2CHECKOUT_MERCHANT_CODE}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex gap-3">
                    {openedFromManage ? (
                        <button
                            onClick={onBackToManage}
                            className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                            Back
                        </button>
                    ) : (
                        <button
                            onClick={onClose}
                            className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        onClick={onAddPayment}
                        disabled={
                            !newPaymentMethod.cardNumber ||
                            !newPaymentMethod.cardholderName ||
                            !newPaymentMethod.expiryMonth ||
                            !newPaymentMethod.expiryYear ||
                            !newPaymentMethod.cvv ||
                            newPaymentMethod.cardNumber.replace(/\s/g, '').length < 13
                        }
                        className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Add Card
                    </button>
                </div>
            </div>
        </div>
    );
}
