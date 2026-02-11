import { apiClient } from "@/shared/config/api";
import { getUser } from "@/shared/utils/auth";

// PayHere window interface
declare global {
    interface Window {
        payhere?: {
            startPayment: (payment: any) => void;
            onCompleted: (orderId: string) => void;
            onDismissed: () => void;
            onError: (error: string) => void;
        };
    }
}

export interface PayHerePaymentData {
    orderId: string;
    amount: string | number;
    currency: string;
    items: string;
    customerEmail: string;
    customerPhone: string;
    customerAddress: string;
    customerCity: string;
    customerCountry: string;
    firstName?: string;
    lastName?: string;
    custom1?: string;
    custom2?: string;
    recurrence?: string; // e.g., "1 Month", "1 Year"
    duration?: string; // e.g., "Forever", "1 Year"
    startupFee?: string | number; // Additional fee or discount in 1st payment
}

export interface PayHereCallbacks {
    onCompleted?: (orderId: string) => void;
    onDismissed?: () => void;
    onError?: (error: string) => void;
}

export interface PayHereConfig {
    sandbox?: boolean;
    merchantId?: string;
    notifyUrl?: string;
}

/**
 * Initiates a PayHere payment
 * @param paymentData - Payment and customer information
 * @param callbacks - Payment event callbacks
 * @param config - PayHere configuration (optional, uses env vars by default)
 */
export async function initiatePayHerePayment(
    paymentData: PayHerePaymentData,
    callbacks: PayHereCallbacks = {},
    config: PayHereConfig = {}
): Promise<{ success: boolean; error?: string }> {
    try {
        // Check if PayHere SDK is loaded
        if (!window.payhere) {
            return {
                success: false,
                error: 'Payment service not loaded. Please refresh and try again.'
            };
        }

        const {
            orderId,
            amount,
            currency,
            items,
            customerEmail,
            customerPhone,
            customerAddress,
            customerCity,
            customerCountry,
            firstName,
            lastName,
            custom1,
            custom2,
            recurrence,
            duration,
            startupFee
        } = paymentData;

        // Format amount to 2 decimal places for hash generation
        const amountFormatted = parseFloat(amount.toString()).toFixed(2);

        // Generate hash from backend
        const hashPayload: any = {
            merchant_id: config.merchantId || process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID,
            order_id: orderId,
            amount: amountFormatted,
            currency: currency
        };

        const hashResponse = await apiClient.post('/api/payhere/generate-hash', hashPayload);
        const hash = hashResponse.data.hash;

        // Get user data from cookies for firstName/lastName
        const user = getUser();
        const finalFirstName = firstName || user?.firstName || splitName(items).firstName;
        const finalLastName = lastName || user?.lastName || splitName(items).lastName;

        // Setup PayHere callbacks
        window.payhere.onCompleted = function (orderId: string) {
            console.log("Payment completed. OrderID:" + orderId);
            if (callbacks.onCompleted) {
                callbacks.onCompleted(orderId);
            }
        };

        window.payhere.onDismissed = function () {
            console.log("Payment dismissed");
            if (callbacks.onDismissed) {
                callbacks.onDismissed();
            }
        };

        window.payhere.onError = function (error: string) {
            console.log("Payment error: " + error);
            if (callbacks.onError) {
                callbacks.onError(error);
            }
        };

        // Build payment object
        const payment: any = {
            sandbox: config.sandbox !== undefined ? config.sandbox : process.env.NEXT_PUBLIC_PAYHERE_SANDBOX === 'true',
            merchant_id: config.merchantId || process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID,
            return_url: undefined,
            cancel_url: undefined,
            notify_url: config.notifyUrl || `${window.location.origin}/api/payhere/notify`,
            order_id: orderId,
            items: items,
            amount: amountFormatted,
            currency: currency,
            hash: hash,
            first_name: finalFirstName,
            last_name: finalLastName,
            email: customerEmail,
            phone: customerPhone,
            address: customerAddress,
            city: customerCity,
            country: customerCountry,
            delivery_address: customerAddress,
            delivery_city: customerCity,
            delivery_country: customerCountry
        };

        // Add custom fields if provided
        if (custom1) payment.custom_1 = custom1;
        if (custom2) payment.custom_2 = custom2;
        
        // Add recurring payment fields if provided
        if (recurrence) payment.recurrence = recurrence;
        if (duration) payment.duration = duration;
        
        // Do NOT set startup_fee - omitting it prevents additional charges
        // Only include if explicitly provided and greater than 0
        if (startupFee && parseFloat(startupFee.toString()) > 0) {
            payment.startup_fee = parseFloat(startupFee.toString()).toFixed(2);
        }

        console.log("Initiating PayHere payment with data:", {
            order_id: payment.order_id,
            amount: payment.amount,
            recurrence: payment.recurrence,
            duration: payment.duration,
            startup_fee: payment.startup_fee
        });

        // Start PayHere payment
        window.payhere.startPayment(payment);

        return { success: true };

    } catch (error: any) {
        console.error("Failed to initiate payment:", error);
        const errorMessage = error.response?.data?.message || error.message || "Unknown error";
        return {
            success: false,
            error: `Failed to initiate payment: ${errorMessage}`
        };
    }
}

/**
 * Helper function to split full name into first and last name
 * @param fullName - Full name to split
 * @returns Object with firstName and lastName
 */
export function splitName(fullName: string): { firstName: string; lastName: string } {
    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || 'Name';
    return { firstName, lastName };
}
