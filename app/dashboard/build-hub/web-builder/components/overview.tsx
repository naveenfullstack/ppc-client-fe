"use client";

import { useState, useEffect, useMemo } from "react";
import ActiveProject, { DevRequest } from "./activeProject/ActiveProject";
import WebsiteWizard from "./activeProject/WebsiteWizard";
import Cookies from "js-cookie";
import { useWorkRequests, WorkRequest } from "@/shared/hooks/useWorkRequests";
import SetupTab from "./setup/setup";

interface OverviewTabProps {
    websiteId?: string;
}

export default function OverviewTab({ websiteId }: OverviewTabProps) {
    const [showRequestForm, setShowRequestForm] = useState(false);
    const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
    const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string>("");

    // Get workspace ID from cookie
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                setCurrentWorkspaceId(workspaceData.workspaceId || "");
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
                setCurrentWorkspaceId("");
            }
        }
    }, []);

    // Fetch work requests from API
    const { data: workRequestsData, isLoading, error, refetch } = useWorkRequests(currentWorkspaceId);

    // Transform API data to DevRequest format
    const devRequests = useMemo<DevRequest[]>(() => {
        if (!workRequestsData?.workRequests) {
            return [];
        }

        // Filter requests: only show if websiteId is provided and matches projectId
        const filteredRequests = websiteId
            ? workRequestsData.workRequests.filter((request: WorkRequest) =>
                request.projectId && request.projectId === websiteId
            )
            : workRequestsData.workRequests.filter((request: WorkRequest) => !request.projectId);

        return filteredRequests.map((request: WorkRequest) => {
            // Determine status based on process completion
            let status: "pending" | "in-progress" | "completed" | "cancelled" = "pending";

            if (request.isCompleted) {
                status = "completed";
            } else {
                const hasCompletedSteps = request.process.some(step => step.isCompleted);
                const allStepsCompleted = request.process.every(step => step.isCompleted);

                if (allStepsCompleted) {
                    status = "completed";
                } else if (hasCompletedSteps) {
                    status = "in-progress";
                }
            }

            // Format date
            const formatDate = (dateString: string) => {
                try {
                    const date = new Date(dateString);
                    return date.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    });
                } catch {
                    return dateString;
                }
            };

            return {
                id: request.requestId,
                projectName: request.projectName,
                type: request.type,
                description: request.description,
                workspaceId: request.workspaceId,
                isCommercial: !request.noBudget,
                expectedDeliveryDate: request.expectedDeliveryDate,
                budget: request.budget,
                requirement: request.requirement,
                process: request.process,
                status,
                createdAt: formatDate(request.createdAt)
            };
        });
    }, [workRequestsData, websiteId]);

    // Handler to add new request and refetch
    const handleAddRequest = (newRequest: DevRequest) => {
        refetch(); // Refetch data from API
    };

    // Show loading state
    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Loading requests...</span>
            </div>
        );
    }

    // Show error state
    if (error) {
        return (
            <div className="rounded-lg bg-red-50 border border-red-200 p-6">
                <h3 className="text-red-800 font-semibold mb-2">Error Loading Requests</h3>
                <p className="text-red-600 text-sm">{(error as Error).message}</p>
                <button
                    onClick={() => refetch()}
                    className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                    Retry
                </button>
            </div>
        );
    }

    // Show wizard for empty state or when creating new request
    if (devRequests.length === 0) {
        return (
            <SetupTab/>
            // <WebsiteWizard
            //     currentWorkspaceId={currentWorkspaceId}
            //     projectId={websiteId}
            //     onComplete={refetch}
            // />
        );
    }

    // Show wizard when "Request Development" is clicked
    if (showRequestForm) {
        return (
            <WebsiteWizard
                currentWorkspaceId={currentWorkspaceId}
                projectId={websiteId}
                onComplete={() => {
                    setShowRequestForm(false);
                    refetch();
                }}
            />
        );
    }

    // Show list of requests and details
    return (
        <ActiveProject
            devRequests={devRequests}
            setDevRequests={handleAddRequest as any}
            showRequestForm={showRequestForm}
            setShowRequestForm={setShowRequestForm}
            selectedRequestId={selectedRequestId}
            setSelectedRequestId={setSelectedRequestId}
            currentWorkspaceId={currentWorkspaceId}
        />
    );
}