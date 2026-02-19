'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import Toast, { ToastType } from './Toast';

interface ToastMessage {
    id: string;
    message: string;
    description?: string;
    type: ToastType;
    duration?: number;
    action?: {
        label: string;
        onClick: () => void;
    };
    secondaryAction?: {
        label: string;
        onClick: () => void;
    };
}

interface ToastOptions {
    description?: string;
    duration?: number;
    action?: { label: string; onClick: () => void };
    secondaryAction?: { label: string; onClick: () => void };
}

interface ToastContextType {
    showToast: (message: string, type: ToastType, options?: ToastOptions) => void;
    success: (message: string, options?: ToastOptions) => void;
    error: (message: string, options?: ToastOptions) => void;
    warning: (message: string, options?: ToastOptions) => void;
    info: (message: string, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const showToast = useCallback((
        message: string, 
        type: ToastType, 
        options?: ToastOptions
    ) => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts((prev) => [...prev, { 
            id, 
            message, 
            description: options?.description,
            type, 
            duration: options?.duration ?? 3000, 
            action: options?.action,
            secondaryAction: options?.secondaryAction
        }]);
    }, []);

    const success = useCallback((message: string, options?: ToastOptions) => {
        showToast(message, 'success', options);
    }, [showToast]);

    const error = useCallback((message: string, options?: ToastOptions) => {
        showToast(message, 'error', options);
    }, [showToast]);

    const warning = useCallback((message: string, options?: ToastOptions) => {
        showToast(message, 'warning', options);
    }, [showToast]);

    const info = useCallback((message: string, options?: ToastOptions) => {
        showToast(message, 'info', options);
    }, [showToast]);

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, success, error, warning, info }}>
            {children}
            
            {/* Toast Container - Fixed Top Right */}
            <div className="fixed top-4 right-4 z-[9999] w-full max-w-sm pointer-events-none space-y-3">
                {toasts.map((toast) => (
                    <Toast
                        key={toast.id}
                        id={toast.id}
                        message={toast.message}
                        description={toast.description}
                        type={toast.type}
                        duration={toast.duration}
                        onClose={removeToast}
                        action={toast.action}
                        secondaryAction={toast.secondaryAction}
                    />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export default ToastProvider;
