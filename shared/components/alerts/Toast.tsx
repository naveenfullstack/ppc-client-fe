"use client";

import { useEffect } from 'react';
import { FiCheckCircle, FiXCircle, FiAlertTriangle, FiInfo, FiX } from 'react-icons/fi';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
    id: string;
    message: string;
    description?: string;
    type: ToastType;
    duration?: number;
    onClose: (id: string) => void;
    action?: {
        label: string;
        onClick: () => void;
    };
    secondaryAction?: {
        label: string;
        onClick: () => void;
    };
}

const Toast = ({ id, message, description, type, duration = 3000, onClose, action, secondaryAction }: ToastProps) => {
    useEffect(() => {
        if (duration > 0) {
            const timer = setTimeout(() => {
                onClose(id);
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [id, duration, onClose]);

    const icons = {
        success: { icon: FiCheckCircle, color: 'text-green-500' },
        error: { icon: FiXCircle, color: 'text-red-500' },
        warning: { icon: FiAlertTriangle, color: 'text-yellow-500' },
        info: { icon: FiInfo, color: 'text-gray-400' }
    };

    const { icon: Icon, color } = icons[type];

    return (
        <div
            className="pointer-events-auto w-full max-w-sm bg-white border border-gray-200 rounded-xl shadow-lg animate-slideIn"
            role="alert"
        >
            <div className="p-4">
                <div className="flex items-start gap-3">
                    <Icon className={`h-5 w-5 ${color} flex-shrink-0 mt-0.5`} />
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                            {message}
                        </p>
                        {description && (
                            <p className="mt-1 text-sm text-gray-500">
                                {description}
                            </p>
                        )}
                        {(action || secondaryAction) && (
                            <div className="mt-3 flex items-center gap-4">
                                {action && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            action.onClick();
                                            onClose(id);
                                        }}
                                        className="text-sm font-medium text-blue-600 hover:text-blue-500"
                                    >
                                        {action.label}
                                    </button>
                                )}
                                {secondaryAction && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            secondaryAction.onClick();
                                            onClose(id);
                                        }}
                                        className="text-sm font-medium text-gray-700 hover:text-gray-600"
                                    >
                                        {secondaryAction.label}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => onClose(id)}
                        className="flex-shrink-0 text-gray-400 hover:text-gray-500"
                    >
                        <FiX className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Toast;
