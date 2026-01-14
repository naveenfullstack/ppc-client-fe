import { HiOutlineExclamationCircle as ExclamationCircleIcon } from 'react-icons/hi2';
import { AiOutlineLoading3Quarters } from 'react-icons/ai';

interface BudgetModalProps {
    isOpen: boolean;
    isEdit?: boolean;
    budgetAmount: string;
    monthlyBudget: number;
    thisMonthCost: number;
    budgetActions: {
        sendEmail: boolean;
        sendNotification: boolean;
        pauseServices: boolean;
        alertThreshold: number;
    };
    isLoading?: boolean;
    onBudgetAmountChange: (amount: string) => void;
    onBudgetActionsChange: (actions: any) => void;
    onSetBudget: () => void;
    onClose: () => void;
}

export default function BudgetModal({
    isOpen,
    isEdit = false,
    budgetAmount,
    monthlyBudget,
    thisMonthCost,
    budgetActions,
    isLoading = false,
    onBudgetAmountChange,
    onBudgetActionsChange,
    onSetBudget,
    onClose
}: BudgetModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 max-[420px]:p-0">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto max-h-[90vh] overflow-y-auto max-[420px]:h-full max-[420px]:max-w-full max-[420px]:max-h-full max-[420px]:rounded-none">
                <h3 className="text-lg font-bold text-gray-900 mb-4">{isEdit ? 'Edit Monthly Budget' : 'Set Monthly Budget'}</h3>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Monthly Budget (USD)
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1.5 text-gray-500">$</span>
                        <input
                            type="number"
                            value={budgetAmount}
                            onChange={(e) => onBudgetAmountChange(e.target.value)}
                            className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder={monthlyBudget.toFixed(2)}
                            min="0"
                            step="0.01"
                            disabled={isLoading}
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Current budget: ${monthlyBudget.toFixed(2)}</p>
                </div>

                {!isEdit && (
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-3">
                            Actions when budget threshold reached
                        </label>

                        <div className="space-y-3">
                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={budgetActions.sendEmail}
                                    onChange={(e) => onBudgetActionsChange({ ...budgetActions, sendEmail: e.target.checked })}
                                    className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                    disabled={isLoading}
                                />
                                <div className="flex-1">
                                    <p className="text-sm text-gray-900">Send email alert</p>
                                    <p className="text-xs text-gray-500">Receive an email when threshold is reached</p>
                                </div>
                            </label>

                            <label className="flex items-start gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={budgetActions.pauseServices}
                                    onChange={(e) => onBudgetActionsChange({ ...budgetActions, pauseServices: e.target.checked })}
                                    className="mt-0.5 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                    disabled={isLoading}
                                />
                                <div className="flex-1">
                                    <p className="text-sm text-gray-900">Pause non-critical services</p>
                                    <p className="text-xs text-gray-500">Automatically pause services when budget exceeded</p>
                                </div>
                            </label>
                        </div>
                    </div>
                )}

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Alert Threshold
                    </label>
                    <div className="flex items-center gap-3">
                        <input
                            type="range"
                            min="50"
                            max="100"
                            step="5"
                            value={budgetActions.alertThreshold}
                            onChange={(e) => onBudgetActionsChange({ ...budgetActions, alertThreshold: parseInt(e.target.value) })}
                            className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                            disabled={isLoading}
                        />
                        <span className="text-sm font-semibold text-gray-900 w-12 text-right">{budgetActions.alertThreshold}%</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Trigger alerts when spending reaches this percentage</p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="flex-1 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onSetBudget}
                        disabled={isLoading || (isEdit ? false : (!budgetAmount || parseFloat(budgetAmount) <= 0))}
                        className="flex-1 py-2 text-sm font-medium bg-primary text-white rounded hover:opacity-95 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <AiOutlineLoading3Quarters className="animate-spin h-4 w-4" />
                                {isEdit ? 'Updating...' : 'Creating...'}
                            </>
                        ) : (
                            'Set Budget'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
