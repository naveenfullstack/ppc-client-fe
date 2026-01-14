import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import {
    HiOutlineExclamationCircle as ExclamationCircleIcon,
    HiOutlineXMark as XMarkIcon
} from 'react-icons/hi2';
import { AiOutlineLoading3Quarters } from 'react-icons/ai';

// Extend Window interface for TwoPayClient
declare global {
    interface Window {
        TwoPayClient: any;
    }
}

interface AddPaymentModalProps {
    isOpen: boolean;
    openedFromManage: boolean;
    newPaymentMethod: {
        cardholderName: string;
        setAsDefault: boolean;
    };
    onPaymentMethodChange: (method: any) => void;
    onAddPayment: (token: string) => void;
    onClose: () => void;
    onBackToManage: () => void;
}

export default function AddPaymentModal({
    isOpen,
    openedFromManage,
    newPaymentMethod,
    onPaymentMethodChange,
    onAddPayment,
    onClose,
    onBackToManage
}: AddPaymentModalProps) {
    const [twoPayReady, setTwoPayReady] = useState(false);
    const [tokenizing, setTokenizing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const jsPaymentClientRef = useRef<any>(null);
    const componentRef = useRef<any>(null);

    useEffect(() => {
        if (twoPayReady && isOpen) {
            if (!window.TwoPayClient) return;

            try {
                const merchantCode = process.env.NEXT_PUBLIC_2CHECKOUT_MERCHANT_CODE;
                const client = new window.TwoPayClient(merchantCode);
                jsPaymentClientRef.current = client;

                const component = client.components.create('card');
                component.mount('#card-element-modal');
                componentRef.current = component;
            } catch (error) {
                console.error('Error initializing 2Pay.js:', error);
                setError('Failed to load payment form. Please refresh the page.');
            }
        }

        return () => {
            componentRef.current = null;
            jsPaymentClientRef.current = null;
        };
    }, [twoPayReady, isOpen]);

    const handleAddCard = async () => {
        setTokenizing(true);
        setError(null);

        try {
            if (!jsPaymentClientRef.current || !componentRef.current) {
                throw new Error('Payment service not initialized. Please refresh and try again.');
            }

            const tokenResponse = await new Promise<any>((resolve, reject) => {
                jsPaymentClientRef.current.tokens.generate(componentRef.current, {
                    billing: {
                        name: newPaymentMethod.cardholderName
                    }
                })
                    .then((response: any) => {
                        resolve(response);
                    })
                    .catch((error: any) => {
                        console.error('2Pay.js error:', error);
                        reject(error);
                    });
            });

            // Log the full response from 2Pay.js
            console.log('=== 2Pay.js Full Response ===');
            console.log('Full Response Object:', JSON.stringify(tokenResponse, null, 2));
            console.log('Token:', tokenResponse.token);
            console.log('Available Properties:', Object.keys(tokenResponse));
            console.log('============================');

            const token = tokenResponse.token;
            onAddPayment(token);
        } catch (error: any) {
            console.error('Tokenization error:', error);
            setError(`Card validation failed: ${error.message}`);
        } finally {
            setTokenizing(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <Script
                src={process.env.NEXT_PUBLIC_2CHECKOUT_SCRIPT_URL || ''}
                onLoad={() => {
                    setTwoPayReady(true);
                }}
                onError={() => {
                    console.error('Failed to load payment service');
                    setError('Failed to load payment service. Please refresh the page.');
                }}
            />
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

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-700">{error}</p>
                        </div>
                    )}

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Cardholder Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={newPaymentMethod.cardholderName}
                            onChange={(e) => onPaymentMethodChange({ ...newPaymentMethod, cardholderName: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="John Doe"
                            disabled={tokenizing}
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Card Details <span className="text-red-500">*</span>
                        </label>
                        <div id="card-element-modal" className="min-w-[106%] h-[160px]">
                            {/* 2Pay.js iframe will be mounted here */}
                        </div>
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
                                    Your payment information is encrypted and secure with 2checkout. We use industry-standard security measures to protect your data.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        {openedFromManage ? (
                            <button
                                onClick={onBackToManage}
                                disabled={tokenizing}
                                className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Back
                            </button>
                        ) : (
                            <button
                                onClick={onClose}
                                disabled={tokenizing}
                                className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                        )}
                        <button
                            onClick={handleAddCard}
                            disabled={!twoPayReady || tokenizing || !newPaymentMethod.cardholderName.trim()}
                            className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {tokenizing ? (
                                <>
                                    <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                    Validating...
                                </>
                            ) : (
                                'Add Card'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
