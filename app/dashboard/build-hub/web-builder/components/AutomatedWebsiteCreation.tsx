import { useState, useEffect, useRef } from "react";
import { FaCheckCircle, FaPaperclip, FaRegClock } from "react-icons/fa";
import { DevRequest } from "./activeProject/ActiveProject";
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

const ProcessTimer = ({ createdDate, isCompleted, lastUpdatedDate }: { createdDate: string, isCompleted: boolean, lastUpdatedDate: string }) => {
    const [elapsed, setElapsed] = useState("");
    useEffect(() => {
        const calculateTime = () => {
            const start = new Date(createdDate || new Date()).getTime();
            const end = isCompleted && lastUpdatedDate ? new Date(lastUpdatedDate).getTime() : new Date().getTime();
            const diff = Math.max(0, end - start);
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            const pad = (num: number) => num.toString().padStart(2, '0');
            if (hours > 0) {
                setElapsed(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
            } else {
                setElapsed(`${pad(minutes)}:${pad(seconds)}`);
            }
        };
        calculateTime();
        if (!isCompleted) {
            const interval = setInterval(calculateTime, 1000);
            return () => clearInterval(interval);
        }
    }, [createdDate, isCompleted, lastUpdatedDate]);
    return <span className="font-mono tabular-nums text-gray-600 font-medium">{elapsed}</span>;
};
interface AutomatedWebsiteCreationProps {
    activeWebsiteRequest: DevRequest | undefined;
    commentInputs: { [key: string]: string };
    isUpdating: boolean;
    handleUpdateProcess: (requestId: string, processId: string, payload: any) => void;
    setCommentInputs: React.Dispatch<React.SetStateAction<{ [key: string]: string }>>;
    title: string;
    description: string;
}

export default function AutomatedWebsiteCreation({
    activeWebsiteRequest,
    commentInputs,
    isUpdating,
    handleUpdateProcess,
    setCommentInputs,
    title,
    description
}: AutomatedWebsiteCreationProps) {
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Get current processing step
    const currentStep = activeWebsiteRequest?.process?.find((step: any) => !step.isCompleted);

    // Auto-scroll to bottom when a new process step is added
    useEffect(() => {
        if (scrollContainerRef.current) {
            const container = scrollContainerRef.current;
            container.scrollTo({
                top: container.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [activeWebsiteRequest?.process?.length]);

    return (
        <div className="p-6 bg-white rounded-lg border border-gray-200 max-w-4xl">
            <div className="mb-6 border-b border-gray-100 pb-5">
                <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
                <p className="text-sm text-gray-500 mt-0">{description}</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8 items-start mt-4">
                <div className="flex flex-col justify-between bg-gradient-to-br from-gray-50/70 to-blue-50/40 rounded-2xl border border-gray-100/50 py-8 px-6 h-full min-h-[530px]">
                    {/* AI Animation */}
                    <div className="flex items-center justify-center">
                        <DotLottieReact
                            src="/lottie/ai-code.lottie"
                            loop
                            autoplay
                            style={{ width: "330px", height: "330px" }}
                        />
                    </div>

                    {/* Current Activity */}
                    <div className="w-full space-y-4">
                        {/* Status Badge */}
                        <div className="flex items-center justify-center gap-2">
                            <div className="flex gap-1">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse animation-delay-100"></div>
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse animation-delay-200"></div>
                            </div>
                            <span className="text-xs font-semibold text-blue-600 uppercase tracking-widest">Processing</span>
                        </div>

                        {/* Current Step Highlight */}
                        {currentStep ? (
                            <div className="bg-white rounded-lg border border-blue-100 p-3">
                                <p className="text-xs text-gray-500 font-medium mb-1">Currently working on:</p>
                                <h3 className="text-sm font-semibold text-gray-900">{currentStep.name}</h3>
                                <p className="text-xs text-blue-600 mt-2 flex items-center gap-1">
                                    <ProcessTimer
                                        createdDate={currentStep.createdDate}
                                        isCompleted={currentStep.isCompleted}
                                        lastUpdatedDate={currentStep.lastUpdatedDate}
                                    />
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-lg border border-green-100 p-3 text-center">
                                <p className="text-xs text-green-600 font-semibold">Finalizing your website...</p>
                            </div>
                        )}
                    </div>
                </div>
                <div 
                    ref={scrollContainerRef}
                    className="flex flex-col gap-2 max-h-[530px] overflow-y-auto pr-2 custom-scrollbar"
                >
                    {activeWebsiteRequest?.process?.map((step: any, index: number) => (
                        <div key={step.processId || index} className="p-4 border border-gray-200 rounded-xl bg-white flex flex-col gap-3">
                            <div className="flex gap-4">
                                <div className="mt-0.5 flex-shrink-0">
                                    {step.isCompleted ? (
                                        <FaCheckCircle className="text-blue-500 text-xl" />
                                    ) : (
                                        <svg className="animate-spin h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-base font-medium text-gray-900 leading-tight mb-1.5">{step.name}</h4>
                                    <div className="text-sm text-gray-500 flex items-center gap-1.5 truncate">
                                        {step.isCompleted ? (
                                            <span className="text-xs text-gray-400 tracking-wide">
                                                Completed: {new Date(step.lastUpdatedDate || new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                                            </span>
                                        ) : (
                                            <>
                                                <FaRegClock className="text-gray-400" />
                                                <ProcessTimer
                                                    createdDate={step.createdDate}
                                                    isCompleted={step.isCompleted}
                                                    lastUpdatedDate={step.lastUpdatedDate}
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {step.attachments?.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-0 ml-9">
                                    {step.attachments.map((file: any) => (
                                        <a key={file.assetId} href={file.s3Url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-100 text-gray-700 transition-colors">
                                            <FaPaperclip className="text-gray-400" /> {file.fileName || file.FileName}
                                        </a>
                                    ))}
                                </div>
                            )}

                            {step.url && (
                                <div className="flex gap-2 mt-0 ml-9">
                                    <a 
                                        href={step.url} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="flex items-center gap-1.5 text-xs bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-100 text-blue-600 transition-colors font-medium"
                                        title={step.url}
                                    >
                                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4m-4-6l6-6m0 0H9m7 0v7" />
                                        </svg>
                                        {step.url}
                                    </a>
                                </div>
                            )}

                            {step.userInputRequred && !step.userComment && (
                                <div className="mt-0 ml-9">
                                    <textarea
                                        className="w-full text-sm border border-gray-200 rounded-lg p-3 mb-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none transition-all"
                                        rows={2}
                                        placeholder="Add required information for the team..."
                                        value={commentInputs[step.processId] || ""}
                                        onChange={(e) => setCommentInputs(prev => ({ ...prev, [step.processId]: e.target.value }))}
                                    ></textarea>
                                    <button
                                        className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                                        disabled={isUpdating || !commentInputs[step.processId]?.trim()}
                                        onClick={() => activeWebsiteRequest?.id && handleUpdateProcess(activeWebsiteRequest.id, step.processId, { userComment: commentInputs[step.processId] })}
                                    >
                                        {isUpdating ? "Submitting..." : "Submit"}
                                    </button>
                                </div>
                            )}

                            {step.userComment && step.userInputRequred && (
                                <div className="mt-0 ml-9 bg-gray-50 rounded-lg p-3 text-sm text-gray-700 border border-gray-100">
                                    <span className="font-semibold text-gray-900 block mb-1">Your input:</span>
                                    {step.userComment}
                                </div>
                            )}

                            {step.approvelRequired && (step.userApprovelResponce === null || step.userApprovelResponce === undefined) && (
                                <div className="mt-0 ml-9">
                                    <div className="flex gap-2">
                                        <button
                                            className="px-4 py-1.5 pt-1 bg-blue-500 text-white text-xs font-medium rounded hover:bg-blue-600 transition disabled:opacity-50"
                                            disabled={isUpdating}
                                            onClick={() => activeWebsiteRequest?.id && handleUpdateProcess(activeWebsiteRequest.id, step.processId, { userApprovelResponce: true })}
                                        >
                                            Approve
                                        </button>
                                        <button
                                            className="px-4 py-1.5 pt-1 bg-white text-gray-700 border border-gray-300 text-xs font-medium rounded hover:bg-gray-50 transition disabled:opacity-50"
                                            disabled={isUpdating}
                                            onClick={() => activeWebsiteRequest?.id && handleUpdateProcess(activeWebsiteRequest.id, step.processId, { userApprovelResponce: false })}
                                        >
                                            Decline
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step.approvelRequired && step.userApprovelResponce !== null && step.userApprovelResponce !== undefined && (
                                <div className="mt-0 ml-9 inline-flex items-center py-1.5 rounded-full text-xs font-medium w-max">
                                    <span className="text-gray-500 mr-2">Your response:</span>
                                    <span className={step.userApprovelResponce ? "text-green-600" : "text-red-600"}>
                                        {step.userApprovelResponce ? 'Approved' : 'Declined'}
                                    </span>
                                </div>
                            )}
                        </div>
                    ))}
                    {(!activeWebsiteRequest?.process || activeWebsiteRequest.process.length === 0) && (
                        <div className="text-sm text-gray-500 flex items-center justify-center h-full">No active process tasks.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
