"use client";

import { useState } from "react";
import { IoIosCheckmarkCircleOutline } from "react-icons/io";
import { FaLink } from "react-icons/fa6";
import { IoDocumentOutline } from "react-icons/io5";
import { MdOutlineFileDownload } from "react-icons/md";
import { VscLoading } from "react-icons/vsc";
import { apiClient, API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";
import { uploadToS3, generateSignedUrl } from "@/shared/utils/s3Upload";
import { getAuthToken } from "@/shared/utils/auth";
import Toast from "@/shared/components/Toast";

interface Attachment {
    assetId: string;
    s3Url: string;
    FileName: string;
    fileType: string;
}

interface ProcessStep {
    processId?: string;
    name: string;
    domain: string;
    createdDate: string;
    lastUpdatedDate: string;
    isCompleted: boolean;
    attachments: Attachment[];
    approvalReq?: boolean;
    approval?: boolean;
}

interface Requirement {
    notes: string;
    attachments: Attachment[];
    designURL: string;
    priority: "low" | "medium" | "high";
    expectedFunctionalities: string[];
}

export interface DevRequest {
    id?: string;
    projectName: string;
    type: string;
    description: string;
    workspaceId: string;
    isCommercial: boolean;
    expectedDeliveryDate: string;
    budget: number;
    requirement: Requirement;
    process: ProcessStep[];
    status?: "pending" | "in-progress" | "completed" | "cancelled";
    createdAt?: string;
}

interface ActiveProjectProps {
    devRequests: DevRequest[];
    setDevRequests: (requests: DevRequest[]) => void;
    showRequestForm: boolean;
    setShowRequestForm: (show: boolean) => void;
    selectedRequestId: string | null;
    setSelectedRequestId: (id: string | null) => void;
    currentWorkspaceId: string;
}

export default function ActiveProject({
    devRequests,
    setDevRequests,
    showRequestForm,
    setShowRequestForm,
    selectedRequestId,
    setSelectedRequestId,
    currentWorkspaceId
}: ActiveProjectProps) {
    const [projectName, setProjectName] = useState("");
    const [projectType, setProjectType] = useState("");
    const [description, setDescription] = useState("");
    const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
    const [budget, setBudget] = useState("");
    const [noBudget, setNoBudget] = useState(false);
    const [requirementNotes, setRequirementNotes] = useState("");
    const [designURL, setDesignURL] = useState("");
    const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
    const [expectedFunctionalities, setExpectedFunctionalities] = useState<string[]>([]);
    const [functionalityInput, setFunctionalityInput] = useState("");
    const [attachments, setAttachments] = useState<File[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [approvingProcessId, setApprovingProcessId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);

    // Handle approving a process step
    const handleApproveProcess = async (requestId: string, processId: string) => {
        setApprovingProcessId(processId);

        try {
            const token = getAuthToken();

            const response = await apiClient.patch(
                API_ENDPOINTS.WORK_REQ_PROCESS_APPROVE(requestId, processId),
                {},
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'apiKey': API_HEADERS.apiKey,
                        'clientId': API_HEADERS.clientId,
                    }
                }
            );

            console.log('Process approved successfully:', response.data);

            // Show success toast
            setToast({ message: 'Process approved successfully!', type: 'success' });

            // Refresh the dev requests to show updated data
            // Parent component should handle refetching
            setDevRequests([...devRequests]);

        } catch (error: any) {
            console.error('Error approving process:', error);
            setToast({
                message: error.response?.data?.message || error.message || 'Failed to approve process. Please try again.',
                type: 'error'
            });
        } finally {
            setApprovingProcessId(null);
        }
    };

    // Handle generating signed URLs for attachments
    const handleAttachmentClick = async (s3Url: string, fileName: string, e: React.MouseEvent) => {
        e.preventDefault();

        try {
            const result = await generateSignedUrl(s3Url, 900); // 15 minutes = 900 seconds

            if (result.success && result.signedUrl) {
                // Open in new tab
                window.open(result.signedUrl, '_blank');
            } else {
                console.error('Failed to generate signed URL:', result.error);
                setToast({ message: 'Failed to open file. Please try again.', type: 'error' });
            }
        } catch (error) {
            console.error('Error opening attachment:', error);
            setToast({ message: 'Failed to open file. Please try again.', type: 'error' });
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setAttachments([...attachments, ...Array.from(e.target.files)]);
            // Reset the input so the same file can be added again if needed
            e.target.value = '';
        }
    };

    const handleAddFunctionality = () => {
        if (functionalityInput.trim() && !expectedFunctionalities.includes(functionalityInput.trim())) {
            setExpectedFunctionalities([...expectedFunctionalities, functionalityInput.trim()]);
            setFunctionalityInput("");
        }
    };

    const handleRemoveFunctionality = (index: number) => {
        setExpectedFunctionalities(expectedFunctionalities.filter((_, i) => i !== index));
    };

    const formatBudget = (value: string) => {
        // Remove all non-digit characters
        const numericValue = value.replace(/\D/g, '');
        // Format with commas
        return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    };

    const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const inputValue = e.target.value;
        // Remove commas and keep only digits
        const numericValue = inputValue.replace(/,/g, '');
        setBudget(numericValue);
        // If user enters a value, uncheck noBudget
        if (numericValue) {
            setNoBudget(false);
        }
    };

    const handleSubmitRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitError("");

        try {
            // Upload attachments to S3
            const formattedAttachments: Attachment[] = [];

            for (const file of attachments) {
                const uploadResult = await uploadToS3(file);

                if (uploadResult.success && uploadResult.assetId && uploadResult.s3Url) {
                    formattedAttachments.push({
                        assetId: uploadResult.assetId,
                        s3Url: uploadResult.s3Url,
                        FileName: file.name,
                        fileType: file.type || "document"
                    });
                } else {
                    throw new Error(`Failed to upload ${file.name}`);
                }
            }

            // Prepare request data in exact structure specified
            const requestData = {
                projectName,
                type: projectType,
                description,
                workspaceId: currentWorkspaceId,
                expectedDeliveryDate,
                budget: noBudget ? 0 : (parseFloat(budget) || 0),
                noBudget,
                requirement: {
                    notes: requirementNotes,
                    designURL,
                    priority,
                    attachments: formattedAttachments,
                    expectedFunctionalities
                },
                process: [
                    {
                        name: "Development Reqested",
                        domain: ""
                    }
                ]
            };

            // Get auth token
            const token = getAuthToken();

            // Send POST request to API
            const response = await apiClient.post(API_ENDPOINTS.WORK_REQ, requestData, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            console.log('Development request submitted successfully:', response.data);

            // Notify parent component to refetch data
            setDevRequests(devRequests); // This triggers refetch in parent

            // Hide form and select the new request
            setShowRequestForm(false);

            // Set selected request ID if available in response
            if (response.data.requestId) {
                setSelectedRequestId(response.data.requestId);
            }

            // Reset form
            setProjectName("");
            setProjectType("");
            setDescription("");
            setExpectedDeliveryDate("");
            setBudget("");
            setNoBudget(false);
            setRequirementNotes("");
            setDesignURL("");
            setPriority("medium");
            setExpectedFunctionalities([]);
            setFunctionalityInput("");
            setAttachments([]);

        } catch (error: any) {
            console.error('Error submitting development request:', error);
            setSubmitError(error.response?.data?.message || error.message || 'Failed to submit request. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedRequest = devRequests.find(req => req.id === selectedRequestId);

    const getStatusColor = (status: string) => {
        switch (status) {
            case "completed": return "bg-green-100 text-green-700 border-green-200";
            case "in-progress": return "bg-blue-100 text-blue-700 border-blue-200";
            case "pending": return "bg-yellow-100 text-yellow-700 border-yellow-200";
            case "cancelled": return "bg-red-100 text-red-700 border-red-200";
            default: return "bg-gray-100 text-gray-700 border-gray-200";
        }
    };

    // Show individual request details
    if (selectedRequestId && selectedRequest) {
        return (
            <div className="space-y-6">
                {/* Back Button */}
                <button
                    onClick={() => setSelectedRequestId(null)}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Requests
                </button>

                {/* Request Header */}
                <div className="rounded-lg max-w-4xl bg-white border border-gray-300 p-6">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h2 className="text-lg font-semibold text-gray-900">{selectedRequest.projectName || selectedRequest.id || 'Untitled Project'}</h2>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedRequest.status || 'pending')}`}>
                                    {(selectedRequest.status || 'pending').replace('-', ' ').toUpperCase()}
                                </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-1">{selectedRequest.type}</p>
                            {selectedRequest.description && (
                                <p className="text-sm text-gray-600 mb-1">{selectedRequest.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-2">
                                <p className="text-xs text-gray-500">Requested: {selectedRequest.createdAt}</p>
                                {selectedRequest.budget && (
                                    <p className="text-xs text-gray-500">Budget: ${typeof selectedRequest.budget === 'number' ? selectedRequest.budget.toLocaleString() : selectedRequest.budget}</p>
                                )}
                                {selectedRequest.expectedDeliveryDate && (
                                    <p className="text-xs text-gray-500">Delivery: {new Date(selectedRequest.expectedDeliveryDate).toLocaleDateString()}</p>
                                )}
                                {selectedRequest.requirement && (
                                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${selectedRequest.requirement.priority === 'high' ? 'bg-red-100 text-red-700' : selectedRequest.requirement.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                                        {selectedRequest.requirement.priority.toUpperCase()} PRIORITY
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Requirement Attachments Section */}
                {selectedRequest.requirement && selectedRequest.requirement.attachments && selectedRequest.requirement.attachments.length > 0 && (
                    <div className="rounded-lg max-w-4xl bg-white border border-gray-300 p-6">
                        <h3 className="text-md font-semibold text-gray-900 mb-4">Project Attachments</h3>
                        <div className="flex flex-wrap gap-3">
                            {selectedRequest.requirement.attachments.map((attachment, index) => (
                                <button
                                    key={attachment.assetId || index}
                                    onClick={(e) => handleAttachmentClick(attachment.s3Url, attachment.FileName, e)}
                                    className="flex items-center gap-2 px-3 py-2 border border-gray-300 bg-gray-50 rounded-lg hover:bg-gray-100 hover:border-blue-400 transition-all group cursor-pointer"
                                >
                                    <IoDocumentOutline className="text-gray-600 text-lg group-hover:text-blue-600" />
                                    <div className="flex flex-col items-start">
                                        <span className="text-sm font-medium text-gray-900">
                                            {attachment.FileName.length > 20
                                                ? attachment.FileName.substring(0, 20) + '...'
                                                : attachment.FileName}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                            {attachment.fileType.length > 20
                                                ? attachment.fileType.substring(0, 20) + '...'
                                                : attachment.fileType}
                                        </span>
                                    </div>
                                    <MdOutlineFileDownload className="text-gray-600 text-lg group-hover:text-blue-600" />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Project Progress Section */}
                <div className="rounded-lg max-w-4xl">
                    <div className="mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">Project Progress</h2>
                        <p className="text-sm text-gray-500">Track your website development journey</p>
                    </div>

                    <div className="space-y-3 text-black">
                        {selectedRequest.process && selectedRequest.process.length > 0 ? (
                            selectedRequest.process.map((processStep, index) => (
                                <div key={processStep.processId || index} className="p-3 rounded border border-gray-300 bg-white flex items-start gap-3 justify-between">
                                    <div className="flex items-start gap-3 flex-1 min-w-0">
                                        {processStep.isCompleted ? (
                                            <IoIosCheckmarkCircleOutline className="text-green-600 text-2xl flex-shrink-0" />
                                        ) : (
                                            <VscLoading className="text-orange-400 text-2xl animate-spin flex-shrink-0" />
                                        )}
                                        <div className="space-y-2 flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-semibold">{processStep.name}</p>
                                                {processStep.approval && (
                                                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded-full border border-green-200">
                                                        Approved
                                                    </span>
                                                )}
                                            </div>
                                            {processStep.domain && (
                                                <a 
                                                    href={processStep.domain} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer" 
                                                    className="flex items-center gap-1 text-blue-600 text-sm font-semibold hover:text-blue-800 truncate max-w-full"
                                                    title={processStep.domain}
                                                >
                                                    <span className="truncate">{processStep.domain.replace(/^https?:\/\//, '')}</span>
                                                    <FaLink className="flex-shrink-0" />
                                                </a>
                                            )}
                                            {processStep.attachments && processStep.attachments.length > 0 && (
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    {processStep.attachments.map((attachment, attIndex) => (
                                                        <button
                                                            key={attachment.assetId || attIndex}
                                                            onClick={(e) => handleAttachmentClick(attachment.s3Url, attachment.FileName, e)}
                                                            className="flex items-center w-fit px-2 hover:cursor-pointer border border-gray-300 bg-gray-50 p-0.5 rounded text-sm gap-2 font-semibold hover:bg-gray-100 transition-colors"
                                                        >
                                                            <IoDocumentOutline />
                                                            <div>
                                                                {attachment.FileName.length > 10
                                                                    ? attachment.FileName.substring(0, 10) + '...'
                                                                    : attachment.FileName}
                                                            </div>
                                                            <MdOutlineFileDownload />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="space-y-2 flex-shrink-0">
                                        <p className="text-sm font-semibold whitespace-nowrap">
                                            {new Date(processStep.lastUpdatedDate || processStep.createdDate).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}
                                        </p>
                                        {processStep.approvalReq && !processStep.approval && (
                                            <div className="flex justify-end">
                                                <button
                                                    onClick={() => handleApproveProcess(selectedRequest.id!, processStep.processId!)}
                                                    disabled={approvingProcessId === processStep.processId}
                                                    className="bg-blue-600 text-white p-1 px-4 font-semibold text-sm rounded hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center gap-2"
                                                >
                                                    {approvingProcessId === processStep.processId ? (
                                                        <>
                                                            <VscLoading className="animate-spin" />
                                                            Approving...
                                                        </>
                                                    ) : (
                                                        'Approve'
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="p-4 text-center text-gray-500 text-sm">
                                No process steps available
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 text-black">
            {/* Request Development Section */}
            <div className="rounded-lg max-w-4xl bg-white border border-gray-300 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 mb-1">Development Request</h2>
                        <p className="text-sm text-gray-500">Submit your website development requirements</p>
                    </div>
                    {!showRequestForm && (
                        <button
                            onClick={() => setShowRequestForm(true)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Request Development
                        </button>
                    )}
                </div>

                {showRequestForm && (
                    <form onSubmit={handleSubmitRequest} className="space-y-4 mt-6">
                        {/* Project Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Project Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                placeholder="Enter project name"
                                required
                            />
                        </div>

                        {/* Project Type and Workspace ID */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Project Type <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={projectType}
                                    onChange={(e) => setProjectType(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none bg-white text-gray-900"
                                    required
                                >
                                    <option value="" className="text-gray-500">Select type</option>
                                    <option value="application" className="text-gray-900">Application</option>
                                    <option value="website" className="text-gray-900">Website</option>
                                    <option value="ecommerce" className="text-gray-900">E-commerce</option>
                                    <option value="landing-page" className="text-gray-900">Landing Page</option>
                                    <option value="web-app" className="text-gray-900">Web Application</option>
                                    <option value="other" className="text-gray-900">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Workspace ID
                                </label>
                                <input
                                    type="text"
                                    value={currentWorkspaceId}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none bg-gray-50 cursor-not-allowed"
                                    placeholder="workspace_12345"
                                    readOnly
                                    disabled
                                />
                            </div>
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Project Description <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none resize-none"
                                placeholder="Provide a brief description of your project"
                                required
                            />
                        </div>

                        {/* Commercial and Delivery Date */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Expected Delivery Date <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={expectedDeliveryDate}
                                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Budget (USD) {!noBudget && <span className="text-red-500">*</span>}
                                </label>
                                <input
                                    type="text"
                                    value={noBudget ? '' : formatBudget(budget)}
                                    onChange={handleBudgetChange}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                                    placeholder="50,000"
                                    required={!noBudget}
                                    disabled={noBudget}
                                />
                                <div className="flex items-center gap-2 mt-2">
                                    <input
                                        type="checkbox"
                                        id="noBudget"
                                        checked={noBudget}
                                        onChange={(e) => {
                                            setNoBudget(e.target.checked);
                                            if (e.target.checked) {
                                                setBudget('');
                                            }
                                        }}
                                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                    />
                                    <label htmlFor="noBudget" className="text-sm text-gray-600 cursor-pointer">
                                        No budget specified
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Requirements Section */}
                        <div className="border-t border-gray-300 pt-4 mt-6">
                            <h3 className="text-sm font-semibold text-gray-900 mb-3">Requirements</h3>

                            {/* Requirement Notes */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Requirements Notes <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={requirementNotes}
                                    onChange={(e) => setRequirementNotes(e.target.value)}
                                    rows={4}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none resize-none"
                                    placeholder="Describe detailed project requirements and specifications"
                                    required
                                />
                            </div>

                            {/* Design URL and Priority */}
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Design URL if available
                                    </label>
                                    <input
                                        type="url"
                                        value={designURL}
                                        onChange={(e) => setDesignURL(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                        placeholder="http://example.com/designs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Priority <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={priority}
                                        onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none bg-white text-gray-900"
                                        required
                                    >
                                        <option value="low" className="text-gray-900">Low</option>
                                        <option value="medium" className="text-gray-900">Medium</option>
                                        <option value="high" className="text-gray-900">High</option>
                                    </select>
                                </div>
                            </div>

                            {/* Expected Functionalities */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Expected Functionalities
                                </label>
                                <div className="flex gap-2 mb-2">
                                    <input
                                        type="text"
                                        value={functionalityInput}
                                        onChange={(e) => setFunctionalityInput(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddFunctionality())}
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none"
                                        placeholder="e.g., User authentication"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddFunctionality}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                                    >
                                        Add
                                    </button>
                                </div>
                                {expectedFunctionalities.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {expectedFunctionalities.map((func, index) => (
                                            <div key={index} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded text-sm">
                                                <span className="text-gray-900">{func}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveFunctionality(index)}
                                                    className="text-red-600 hover:text-red-800"
                                                >
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* File Attachments */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                Attachments
                            </label>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-blue-400 transition-colors">
                                <input
                                    type="file"
                                    multiple
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip"
                                />
                                <label
                                    htmlFor="file-upload"
                                    className="flex flex-col items-center cursor-pointer"
                                >
                                    <svg className="w-8 h-8 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                    </svg>
                                    <span className="text-sm text-gray-600">
                                        Click to upload or drag and drop
                                    </span>
                                    <span className="text-xs text-gray-500 mt-1">
                                        PDF, DOC, Images, ZIP (max 10MB each)
                                    </span>
                                </label>
                            </div>
                            {attachments.length > 0 && (
                                <div className="mt-3 space-y-2">
                                    {attachments.map((file, index) => (
                                        <div key={index} className="flex items-center justify-between px-3 py-2 bg-white border border-gray-300 rounded-lg group hover:border-gray-400 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm text-gray-900 font-medium">{file.name}</span>
                                                    <span className="text-xs text-gray-500">
                                                        ({(file.size / 1024).toFixed(1)} KB)
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setAttachments(attachments.filter((_, i) => i !== index))}
                                                className="text-red-500 hover:text-red-700 transition-colors"
                                                title="Remove file"
                                            >
                                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Error Message */}
                        {submitError && (
                            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                                <p className="text-sm text-red-800">{submitError}</p>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <VscLoading className="animate-spin" />
                                        Submitting...
                                    </>
                                ) : (
                                    'Submit Request'
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowRequestForm(false);
                                    setSubmitError("");
                                }}
                                disabled={isSubmitting}
                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors disabled:bg-gray-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {!showRequestForm && devRequests.length === 0 && (
                    <div className="flex items-center gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-sm text-blue-800">
                            No development requests yet. Click "New Request" to submit your requirements.
                        </p>
                    </div>
                )}
            </div>

            {/* Toast Notification */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            {/* Development Requests List */}
            {!showRequestForm && devRequests.length > 0 && (
                <div className="rounded-lg max-w-4xl">
                    <h3 className="text-md font-semibold text-gray-900 mb-4">All Requests ({devRequests.length})</h3>
                    <div className="space-y-3">
                        {devRequests.map((request) => (
                            <div
                                key={request.id}
                                onClick={() => setSelectedRequestId(request.id ?? null)}
                                className="p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group"
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h4 className="font-semibold text-sm text-gray-900 group-hover:text-blue-600">
                                                {request.projectName || request.id}
                                            </h4>
                                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(request.status || 'pending')}`}>
                                                {(request.status || 'pending').replace('-', ' ').toUpperCase()}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-700 mb-1">{request.type}</p>
                                        <p className="text-xs text-gray-500 line-clamp-2">{request.description}</p>
                                        <div className="flex items-center gap-4 mt-3">
                                            <span className="text-xs text-gray-500">Created: {request.createdAt}</span>
                                            {request.process && (
                                                <span className="text-xs text-gray-500">
                                                    Progress: {request.process.filter(s => s.isCompleted).length}/{request.process.length}
                                                </span>
                                            )}
                                            {request.budget && (
                                                <span className="text-xs text-gray-500">
                                                    Budget: ${typeof request.budget === 'number' ? request.budget.toLocaleString() : request.budget}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-blue-600 flex-shrink-0 ml-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
