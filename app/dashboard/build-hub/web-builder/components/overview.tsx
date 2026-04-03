"use client";

import { useState, useEffect, useMemo } from "react";
import { DevRequest } from "./activeProject/ActiveProject";
import Cookies from "js-cookie";
import { useWorkRequests, WorkRequest } from "@/shared/hooks/useWorkRequests";
import SetupTab from "./setup/setup";
import { useSubscription } from "@/shared/hooks/useSubscription";
import { BILLING_IDS } from "@/shared/config/billing";
import { API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";
import AutomatedWebsiteCreation from "./AutomatedWebsiteCreation";
import { useQueryClient } from "@tanstack/react-query";

interface OverviewTabProps {
    websiteId?: string;
}

export default function OverviewTab({ websiteId }: OverviewTabProps) {
    const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string>("");
    const [currentSubscriptionId, setCurrentSubscriptionId] = useState<string>("");
    const [commentInputs, setCommentInputs] = useState<{ [key: string]: string }>({});
    const [isUpdating, setIsUpdating] = useState(false);
    const queryClient = useQueryClient();

    // Get workspace ID from cookie
    useEffect(() => {
        const saved = Cookies.get('pepcut_selected_workspace');
        if (saved) {
            try {
                const workspaceData = JSON.parse(saved);
                setCurrentWorkspaceId(workspaceData.workspaceId || "");
                setCurrentSubscriptionId(workspaceData.subscriptionId || "");
            } catch (e) {
                console.error('Failed to parse saved workspace:', e);
                setCurrentWorkspaceId("");
                setCurrentSubscriptionId("");
            }
        }
    }, []);

    const { data: subscriptionData } = useSubscription(currentSubscriptionId);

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
            const status = request.isCompleted;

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

    const activeWebsiteRequest = useMemo(() => {
        return devRequests.find((req: any) => req.type === 'new-website' && !req.status)
            || devRequests.find((req: any) => req.type === 'maintain-site' && !req.status)
            || devRequests.find((req: any) => req.type === 'new-website');
    }, [devRequests]);

    // Effect to handle real-time updates via WebSocket
    useEffect(() => {
        if (isLoading || !activeWebsiteRequest?.id || !currentWorkspaceId) {
            return;
        }

        let ws: WebSocket | null = null;
        let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
        let isComponentMounted = true;

        const requestId = activeWebsiteRequest.id;
        const workspaceId = currentWorkspaceId;

        const connect = () => {
            if (!requestId || !workspaceId) return;
            
            const wsUrl = API_ENDPOINTS.WORK_REQUEST_WEBHOOKS(workspaceId, requestId);
            ws = new WebSocket(wsUrl);

            ws.onopen = () => {
                console.log("WebSocket connection established for real-time updates.");
            };

            ws.onmessage = (event) => {
                try {
                    const updatedRequest = JSON.parse(event.data);
                    queryClient.setQueryData(['workRequests', workspaceId], (oldData: any) => {
                        if (!oldData || !oldData.workRequests) {
                            return oldData;
                        }
                        const updatedWorkRequests = oldData.workRequests.map((request: any) => {
                            if (request.requestId === updatedRequest.requestId) {
                                return updatedRequest;
                            }
                            return request;
                        });
                        return { ...oldData, workRequests: updatedWorkRequests };
                    });
                } catch (error) {
                    console.error("Error processing WebSocket message:", error);
                }
            };

            ws.onerror = (error) => {
                console.error("WebSocket error:", error);
            };

            ws.onclose = () => {
                console.log("WebSocket connection closed.");
                if (isComponentMounted) {
                    // Attempt to reconnect after 3 seconds
                    reconnectTimeout = setTimeout(connect, 3000);
                }
            };
        };

        connect();

        return () => {
            isComponentMounted = false;
            if (reconnectTimeout) {
                clearTimeout(reconnectTimeout);
            }
            if (ws) {
                ws.close();
            }
        };
    }, [isLoading, activeWebsiteRequest?.id, currentWorkspaceId, queryClient]);

    const handleUpdateProcess = async (requestId: string, processId: string, payload: any) => {
        setIsUpdating(true);
        try {
            const token = Cookies.get("pepcut_auth_token");
            if (!token) throw new Error("No token found");

            const response = await fetch(API_ENDPOINTS.WORK_REQ_PROCESS_APPROVE(requestId, processId), {
                method: 'PATCH',
                headers: {
                    ...API_HEADERS,
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error("Failed to update process");
            }

            // Clear input field if it was a comment submission
            if (payload.userComment) {
                setCommentInputs(prev => ({ ...prev, [processId]: "" }));
            }

            refetch();
        } catch (error) {
            console.error("Error updating process:", error);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <>
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-3 text-gray-600">Loading requests...</span>
                </div>
            ) : error ? (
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
            ) : devRequests.length === 0 ? (
                <div className="flex flex-col gap-6">
                    <SetupTab />
                </div>
            ) : (
                <div className="flex flex-col gap-6">
                    {(() => {
                        const newWebsiteReq = devRequests.find((req: DevRequest) => req.type === 'new-website' && !req.status);
                        const maintainSiteReq = devRequests.find((req: DevRequest) => req.type === 'maintain-site' && !req.status);

                        // If both exist, only show new-website
                        if (newWebsiteReq && maintainSiteReq) {
                            return (
                                <AutomatedWebsiteCreation
                                    key={newWebsiteReq.id}
                                    activeWebsiteRequest={newWebsiteReq}
                                    commentInputs={commentInputs}
                                    isUpdating={isUpdating}
                                    handleUpdateProcess={handleUpdateProcess}
                                    setCommentInputs={setCommentInputs}
                                    title="Automated Website Creation"
                                    description="Sit back and relax. Our AI is autonomously building and configuring your website. Track the real-time progress below; we'll notify you if any approvals are needed."
                                />
                            );
                        }

                        // If only one exists, show it
                        return devRequests.map((req: DevRequest) => {
                            if (req.type === 'new-website' && !req.status) {
                                return (
                                    <AutomatedWebsiteCreation
                                        key={req.id}
                                        activeWebsiteRequest={req}
                                        commentInputs={commentInputs}
                                        isUpdating={isUpdating}
                                        handleUpdateProcess={handleUpdateProcess}
                                        setCommentInputs={setCommentInputs}
                                        title="Automated Website Creation"
                                        description="Sit back and relax. Our AI is autonomously building and configuring your website. Track the real-time progress below; we'll notify you if any approvals are needed."
                                    />
                                );
                            }
                            if (req.type === 'maintain-site' && !req.status) {
                                return (
                                    <AutomatedWebsiteCreation
                                        key={req.id}
                                        activeWebsiteRequest={req}
                                        commentInputs={commentInputs}
                                        isUpdating={isUpdating}
                                        handleUpdateProcess={handleUpdateProcess}
                                        setCommentInputs={setCommentInputs}
                                        title="Automated Website Maintenance"
                                        description = "Your website maintenance is underway. Our AI is actively working on updates and improvements. Monitor the progress in real-time, and we'll alert you if any approvals are needed."
                                    />
                                );
                            }
                            return null;
                        });
                    })()}
                </div>
            )}
        </>
    );
}