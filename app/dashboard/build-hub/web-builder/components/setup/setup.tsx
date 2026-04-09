"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useMultipleBilling, Plan } from "@/shared/hooks/useMultipleBilling";
import { BILLING_IDS } from "@/shared/config/billing";
import { uploadToS3 } from "@/shared/utils/s3Upload";
import Cookies from "js-cookie";
import {
    ProgressBar,
    BuildTypeSelector,
    MaintainPlanSelection,
    AnalyticsPlanSelection,
    WebsitePlanSelection,
    WebsiteProjectInfo,
    WebsiteRequirements,
    MaintainFrameworkStep,
    MaintainCredentialsStep
} from "./components";

type BuildType = "new" | "maintain" | "analytics" | null;

export default function SetupTab() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Extract websiteId from URL (e.g., /dashboard/build-hub/web-builder/[id])
    const websiteId = pathname.split('/').pop();

    // URL Parameters
    const urlType = searchParams.get('type') as BuildType;
    const urlBillingId = searchParams.get('billingId');
    const urlPlanId = searchParams.get('planId');
    const urlIsAnnual = searchParams.get('isAnnual') === 'true' ? true : false;
    const hasUrlParams = !!(urlType || urlBillingId || urlPlanId);

    const [buildType, setBuildType] = useState<BuildType>(null);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState<string>('');
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(urlIsAnnual ? 'annual' : 'monthly');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    // Website wizard form state
    const [websiteType, setWebsiteType] = useState("");
    const [requirements, setRequirements] = useState("");
    const [designURL, setDesignURL] = useState("");
    const [functionalities, setFunctionalities] = useState<string[]>([]);
    const [functionalityInput, setFunctionalityInput] = useState("");
    const [attachments, setAttachments] = useState<File[]>([]);

    // Maintain website form state
    const [framework, setFramework] = useState("");
    const [customFramework, setCustomFramework] = useState("");
    const [websiteUrl, setWebsiteUrl] = useState("");
    const [loginUrl, setLoginUrl] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [noCredentials, setNoCredentials] = useState(false);
    const [otherInfo, setOtherInfo] = useState("");

    const maintenanceBillingId = buildType === 'maintain' && 'MAINTANANCE' in BILLING_IDS
        ? BILLING_IDS.MAINTANANCE.billingId
        : undefined;

    const analyticsBillingId = buildType === 'analytics' && 'ANALYTICS' in BILLING_IDS
        ? BILLING_IDS.ANALYTICS.billingId
        : undefined;

    const websiteBillingId = buildType === 'new' && 'WEBSITE' in BILLING_IDS
        ? BILLING_IDS.WEBSITE.billingId
        : undefined;

    const { data: websiteBillingData, isLoading: isLoadingWebsiteBillingFromAPI } = useMultipleBilling(
        websiteBillingId ? [websiteBillingId] : undefined
    );

    const { data: maintenanceBillingData, isLoading: isLoadingMaintenanceBilling } = useMultipleBilling(
        maintenanceBillingId ? [maintenanceBillingId] : undefined
    );

    const { data: analyticsBillingData, isLoading: isLoadingAnalyticsBilling } = useMultipleBilling(
        analyticsBillingId ? [analyticsBillingId] : undefined
    );

    const maintenanceBilling = maintenanceBillingData?.billings?.[0];
    const analyticsBilling = analyticsBillingData?.billings?.[0];
    const websiteBilling = websiteBillingData?.billings?.[0];
    const isLoadingWebsiteBilling = isLoadingWebsiteBillingFromAPI;

    const selectedPlanInfo = (() => {
        const sourceBilling =
            buildType === 'new'
                ? websiteBilling
                : buildType === 'maintain'
                    ? maintenanceBilling
                    : buildType === 'analytics'
                        ? analyticsBilling
                        : undefined;

        return sourceBilling?.plans?.find((plan: Plan) => plan.id === selectedPlan);
    })();

    // Initialize from URL parameters - pre-populate and advance steps
    useEffect(() => {
        if (urlType && !buildType) {
            setBuildType(urlType);
            // If all params provided, start at step 3 (project details)
            // Otherwise start at step 2 (plan selection)
            if (urlBillingId && urlPlanId) {
                setCurrentStep(3);
                setSelectedPlan(urlPlanId);
            } else {
                setCurrentStep(2);
            }
        } else if (!urlType && urlBillingId && urlPlanId) {
            // Only billing and plan provided, keep at step 1 (Build Type)
            // Don't pre-select plan yet - wait for type selection
            // Then check if billing ID matches
        }
    }, [urlType, urlBillingId, urlPlanId, buildType]);

    // Handle auto-advance when type matches billing ID (for URL params without type)
    useEffect(() => {
        if (buildType && !urlType && urlBillingId && urlPlanId && currentStep === 1) {
            // Check if billing ID matches selected type
            let billingIdMatches = false;
            if (buildType === 'new' && websiteBillingId && urlBillingId === websiteBillingId) {
                billingIdMatches = true;
            } else if (buildType === 'maintain' && maintenanceBillingId && urlBillingId === maintenanceBillingId) {
                billingIdMatches = true;
            } else if (buildType === 'analytics' && analyticsBillingId && urlBillingId === analyticsBillingId) {
                billingIdMatches = true;
            }

            // If billing matches, skip plan selection and use URL plan
            if (billingIdMatches) {
                setSelectedPlan(urlPlanId);
                setCurrentStep(3);
            }
            // Otherwise, let user see and select from plan selection
        }
    }, [buildType, urlType, urlBillingId, urlPlanId, maintenanceBillingId, analyticsBillingId, websiteBillingId, currentStep]);

    useEffect(() => {
        if (buildType === 'maintain' && maintenanceBilling?.plans?.length) {
            // Only auto-select plan if it's not from URL params with matching billing
            const shouldUseUrlPlan = !urlType && urlBillingId && urlPlanId && urlBillingId === maintenanceBillingId;
            if (!shouldUseUrlPlan) {
                const businessPlan = maintenanceBilling.plans.find(
                    (p: Plan) => p.name.toLowerCase() === 'business'
                );
                setSelectedPlan(businessPlan?.id || maintenanceBilling.plans[0]?.id || '');
            }
        }
    }, [maintenanceBilling?.plans, buildType, urlType, urlBillingId, urlPlanId, maintenanceBillingId]);

    useEffect(() => {
        if (buildType === 'analytics' && analyticsBilling?.plans?.length) {
            // Only auto-select plan if it's not from URL params with matching billing
            const shouldUseUrlPlan = !urlType && urlBillingId && urlPlanId && urlBillingId === analyticsBillingId;
            if (!shouldUseUrlPlan) {
                const businessPlan = analyticsBilling.plans.find(
                    (p: Plan) => p.name.toLowerCase() === 'business'
                );
                setSelectedPlan(businessPlan?.id || analyticsBilling.plans[0]?.id || '');
            }
        }
    }, [analyticsBilling?.plans, buildType, urlType, urlBillingId, urlPlanId, analyticsBillingId]);

    useEffect(() => {
        if (buildType === 'new' && websiteBilling?.plans?.length) {
            // Only auto-select plan if it's not from URL params with matching billing
            const shouldUseUrlPlan = !urlType && urlBillingId && urlPlanId && urlBillingId === websiteBillingId;
            if (!shouldUseUrlPlan) {
                const businessPlan = websiteBilling.plans.find(
                    (p: Plan) => p.name.toLowerCase() === 'business'
                );
                setSelectedPlan(businessPlan?.id || websiteBilling.plans[0]?.id || '');
            }
        }
    }, [buildType, websiteBilling, urlType, urlBillingId, urlPlanId, websiteBillingId]);

    // Dynamic steps based on build type and URL params
    const getSteps = () => {
        const baseSteps = [
            { id: 1, name: "Build Type" },
        ];

        // Determine if billing ID matches the selected type
        let billingIdMatches = false;
        if (urlBillingId && buildType) {
            if (buildType === 'new' && websiteBillingId && urlBillingId === websiteBillingId) {
                billingIdMatches = true;
            } else if (buildType === 'maintain' && maintenanceBillingId && urlBillingId === maintenanceBillingId) {
                billingIdMatches = true;
            } else if (buildType === 'analytics' && analyticsBillingId && urlBillingId === analyticsBillingId) {
                billingIdMatches = true;
            }
        }

        // Skip Select Package only if:
        // 1. All three (type, billingId, planId) provided with matching type, OR
        // 2. Only billingId and planId provided AND they match selected type's billing
        const shouldSkipPlanSelection = urlPlanId && billingIdMatches;

        if (!shouldSkipPlanSelection) {
            baseSteps.push({ id: 2, name: "Select Package" });
        }

        if (buildType === 'new') {
            const nextId = baseSteps.length + 1;
            return [
                ...baseSteps,
                { id: nextId, name: "Project Type" },
                { id: nextId + 1, name: "Requirements" },
            ];
        }

        if (buildType === 'maintain') {
            const nextId = baseSteps.length + 1;
            return [
                ...baseSteps,
                { id: nextId, name: "Website Framework" },
                { id: nextId + 1, name: "Credentials" },
            ];
        }

        if (buildType === 'analytics') {
            // Analytics doesn't have additional steps
            return baseSteps;
        }

        return baseSteps;
    };

    const steps = getSteps();
    const totalSteps = steps.length;

    const canProceedToNextStep = () => {
        const currentStepName = steps.find(s => s.id === currentStep)?.name;

        if (currentStepName === "Build Type") return buildType !== null;
        if (currentStepName === "Select Package") {
            if (buildType === 'new' || buildType === 'maintain' || buildType === 'analytics') {
                return selectedPlan !== '';
            }
        }
        if (currentStepName === "Project Type" && buildType === 'new') {
            return websiteType !== '';
        }
        if (currentStepName === "Website Framework" && buildType === 'maintain') {
            if (framework === 'Other') return customFramework.trim() !== '';
            return framework !== '';
        }
        if (currentStepName === "Credentials" && buildType === 'maintain') {
            if (!websiteUrl.trim()) return false;
            if (!noCredentials) {
                return loginUrl.trim() !== '' && username.trim() !== '' && password.trim() !== '';
            }
            return true;
        }
        if (currentStepName === "Requirements" && buildType === 'new') {
            return true;
        }
        return true;
    };

    const handleAddFunctionality = () => {
        if (functionalityInput.trim()) {
            setFunctionalities([...functionalities, functionalityInput.trim()]);
            setFunctionalityInput("");
        }
    };

    const handleRemoveFunctionality = (index: number) => {
        setFunctionalities(functionalities.filter((_, i) => i !== index));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const validFiles = files.filter(file => file.size <= 10 * 1024 * 1024);
            if (validFiles.length !== files.length) {
                setError("Some files were too large. We kept the ones under 10MB! 📦");
            }
            setAttachments([...attachments, ...validFiles]);
        }
    };

    const handleRemoveAttachment = (index: number) => {
        setAttachments(attachments.filter((_, i) => i !== index));
    };

    const handleAnalyticsCheckout = (planId: string) => {
        try {
            // Get workspace ID from cookies
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            const workspaceId = workspaceCookie
                ? JSON.parse(workspaceCookie).workspaceId
                : "";

            if (!workspaceId || !planId) {
                setError("Missing workspace or plan information");
                return;
            }

            // Get analytics billing ID (use URL param if provided, otherwise fetch)
            const billingId = urlBillingId || ('ANALYTICS' in BILLING_IDS
                ? BILLING_IDS.ANALYTICS.billingId
                : "");

            if (!billingId) {
                setError("Analytics billing is not configured");
                return;
            }

            // Build navigate-to URL with websiteId from current URL
            const navigateToUrl = websiteId
                ? `/dashboard/build-hub/web-builder/${websiteId}`
                : '/dashboard/build-hub/web-builder';

            // Build checkout URL
            const checkoutParams = new URLSearchParams({
                workspaceId,
                billingId,
                planId,
                isAnnual: (billingCycle === 'annual').toString(),
                ...(websiteId && { projectId: websiteId }),
                navigateTo: navigateToUrl
            });

            router.push(`/checkout?${checkoutParams.toString()}`);
        } catch (err) {
            setError("Failed to navigate to checkout. Please try again.");
        }
    };

    const handleSubmitMaintenance = async () => {
        setIsSubmitting(true);
        setError("");

        try {
            const currentWorkspaceId = Cookies.get('pepcut_selected_workspace')
                ? JSON.parse(Cookies.get('pepcut_selected_workspace') as string).workspaceId
                : "";

            const formattedAttachments = [];
            for (const file of attachments) {
                const uploadResult = await uploadToS3(file);
                if (uploadResult.success && uploadResult.assetId && uploadResult.s3Url) {
                    formattedAttachments.push({
                        assetId: uploadResult.assetId,
                        s3Url: uploadResult.s3Url,
                        fileName: file.name,
                        fileType: file.type || "document"
                    });
                }
            }

            const selectedPlanBudget = selectedPlanInfo
                ? selectedPlanInfo.oneTime
                    ? Number(selectedPlanInfo.monthlyPrice)
                    : billingCycle === 'annual' && selectedPlanInfo.annualPrice
                        ? Number(selectedPlanInfo.annualPrice)
                        : Number(selectedPlanInfo.monthlyPrice)
                : 0;

            const finalFramework = framework === 'Other' ? customFramework : framework;

            const credentialsNote = noCredentials
                ? 'Credentials Provided: No'
                : `Website URL: https://${websiteUrl}\nLogin URL: ${loginUrl}\nUsername: ${username}\nPassword: Provided`;

            const notes = `
Framework/CMS: ${finalFramework}
${credentialsNote}
Other Information: ${otherInfo || 'N/A'}
`;
            const requestData = {
                projectName: `Maintenance for ${websiteId}`,
                type: 'maintain-site',
                projectId: websiteId,
                description: `Website maintenance package: ${selectedPlanInfo?.name || 'Custom'}`,
                workspaceId: currentWorkspaceId,
                isCompleted: false,
                amount: Number.isFinite(selectedPlanBudget) ? selectedPlanBudget : 0,
                noBudget: false,
                paymentInfo: [],
                requirement: {
                    notes,
                    attachments: formattedAttachments,
                    designURL: '',
                    priority: "Normal",
                    expectedFunctionalities: []
                },
                process: [
                    {
                        name: "Generating Work Plan",
                        isCompleted: false,
                        attachments: [],
                        approvelRequired: false,
                        userApprovelResponce: null,
                        userInputRequred: false,
                        userComment: ""
                    }
                ],
                ...(urlBillingId && { billingId: urlBillingId }),
                ...(urlPlanId && { planId: urlPlanId })
            };

            localStorage.setItem('workRequest', JSON.stringify(requestData));

            const maintenanceBillingId = 'MAINTANANCE' in BILLING_IDS
                ? BILLING_IDS.MAINTANANCE.billingId
                : "";

            if (!maintenanceBillingId) {
                setError("Maintenance billing is not configured");
                setIsSubmitting(false);
                return;
            }

            const navigateToUrl = websiteId
                ? `/dashboard/build-hub/web-builder/${websiteId}`
                : '/dashboard/build-hub/web-builder';

            const checkoutParams = new URLSearchParams({
                workspaceId: currentWorkspaceId,
                billingId: urlBillingId || maintenanceBillingId,
                planId: urlPlanId || selectedPlan,
                isAnnual: (billingCycle === 'annual').toString(),
                isWorkRequest: 'true',
                ...(websiteId && { projectId: websiteId }),
                navigateTo: navigateToUrl
            });

            router.push(`/checkout?${checkoutParams.toString()}`);

        } catch (error: any) {
            setError(error.response?.data?.message || error.message || 'Oops! Something went wrong. Let\'s try again! 🔄');
            setIsSubmitting(false);
        }
    };

    const handleSubmitWebsite = async () => {
        setIsSubmitting(true);
        setError("");

        try {
            const currentWorkspaceId = Cookies.get('pepcut_selected_workspace')
                ? JSON.parse(Cookies.get('pepcut_selected_workspace') as string).workspaceId
                : "";

            const formattedAttachments = [];
            for (const file of attachments) {
                const uploadResult = await uploadToS3(file);
                if (uploadResult.success && uploadResult.assetId && uploadResult.s3Url) {
                    formattedAttachments.push({
                        assetId: uploadResult.assetId,
                        s3Url: uploadResult.s3Url,
                        fileName: file.name,
                        fileType: file.type || "document"
                    });
                }
            }

            const selectedPlanBudget = selectedPlanInfo
                ? selectedPlanInfo.oneTime
                    ? Number(selectedPlanInfo.monthlyPrice)
                    : billingCycle === 'annual' && selectedPlanInfo.annualPrice
                        ? Number(selectedPlanInfo.annualPrice)
                        : Number(selectedPlanInfo.monthlyPrice)
                : 0;

            const requestData = {
                projectName: `${websiteType}`,
                type: "new-website",
                projectId: websiteId,
                description: `Website package: ${selectedPlanInfo?.name || 'Custom'}`,
                workspaceId: currentWorkspaceId,
                isCompleted: false,
                amount: Number.isFinite(selectedPlanBudget) ? selectedPlanBudget : 0,
                noBudget: false,
                paymentInfo: [],
                requirement: {
                    notes: requirements || "",
                    attachments: formattedAttachments,
                    designURL,
                    priority: "Normal",
                    expectedFunctionalities: functionalities
                },
                process: [
                    {
                        name: "Analysing Competitors",
                        isCompleted: false,
                        attachments: [],
                        approvelRequired: false,
                        userApprovelResponce: null,
                        userInputRequred: false,
                        userComment: ""
                    }
                ],
                ...(urlBillingId && { billingId: urlBillingId }),
                ...(urlPlanId && { planId: urlPlanId })
            };

            localStorage.setItem('workRequest', JSON.stringify(requestData));

            // After successful work request creation, navigate to checkout
            const websiteBillingId = 'WEBSITE' in BILLING_IDS
                ? BILLING_IDS.WEBSITE.billingId
                : "";

            if (!websiteBillingId) {
                setError("Website billing is not configured");
                setIsSubmitting(false);
                return;
            }

            // Build navigate-to URL with websiteId from current URL
            const navigateToUrl = websiteId
                ? `/dashboard/build-hub/web-builder/${websiteId}`
                : '/dashboard/build-hub/web-builder';

            // Build checkout URL
            const checkoutParams = new URLSearchParams({
                workspaceId: currentWorkspaceId,
                billingId: urlBillingId || websiteBillingId,
                planId: urlPlanId || selectedPlan,
                isOneTime: 'true',
                isWorkRequest: 'true',
                ...(websiteId && { projectId: websiteId }),
                navigateTo: navigateToUrl
            });

            router.push(`/checkout?${checkoutParams.toString()}`);

        } catch (error: any) {
            setError(error.response?.data?.message || error.message || 'Oops! Something went wrong. Let\'s try again! 🔄');
            setIsSubmitting(false);
        }
    };

    const handleBack = () => {
        const currentStepIndex = steps.findIndex(s => s.id === currentStep);
        if (currentStepIndex > 0) {
            setCurrentStep(steps[currentStepIndex - 1].id);
            setError("");
        }
    };

    const handleNext = () => {
        const currentStepIndex = steps.findIndex(s => s.id === currentStep);
        if (currentStepIndex < steps.length - 1) {
            setCurrentStep(steps[currentStepIndex + 1].id);
            setError("");
        }
    };

    const getPlansCount = () => {
        if (buildType === 'maintain') return maintenanceBilling?.plans?.length || 0;
        if (buildType === 'analytics') return analyticsBilling?.plans?.length || 0;
        if (buildType === 'new') return websiteBilling?.plans?.length || 0;
        return 0;
    };

    return (
        <div
            className={`bg-white border p-4 rounded border-gray-300 ${currentStep === 2 && getPlansCount() > 3 ? "max-w-6xl" : "max-w-4xl"
                } duration-300 space-y-4`}
        >
            {/* Header */}
            <div>
                <h2 className="text-xl font-semibold text-gray-900">Let's Setup your website</h2>
                <p className="text-sm text-gray-500">Tell us your vision so we can get started.</p>
            </div>

            {/* Progress Bar */}
            <ProgressBar currentStep={currentStep} totalSteps={totalSteps} steps={steps} />

            <hr className="text-gray-300" />

            {/* Error Message */}
            {error && (
                <div className="mb-4 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800 flex items-center gap-2">
                    <span>💡</span>
                    <span>{error}</span>
                </div>
            )}

            {/* Step Content */}
            {/* Build Type Selection */}
            {steps.find(s => s.id === currentStep)?.name === "Build Type" && (
                <BuildTypeSelector buildType={buildType} onSelect={setBuildType} />
            )}

            {/* Plan Selection */}
            {steps.find(s => s.id === currentStep)?.name === "Select Package" && (
                <>
                    {buildType === 'new' && (
                        <WebsitePlanSelection
                            websiteBilling={websiteBilling}
                            isLoadingWebsiteBilling={isLoadingWebsiteBilling}
                            selectedPlan={selectedPlan}
                            onSelectPlan={setSelectedPlan}
                            billingCycle={billingCycle}
                            onBillingCycleChange={setBillingCycle}
                        />
                    )}
                    {buildType === 'maintain' && (
                        <MaintainPlanSelection
                            maintenanceBilling={maintenanceBilling}
                            isLoadingMaintenanceBilling={isLoadingMaintenanceBilling}
                            selectedPlan={selectedPlan}
                            onSelectPlan={setSelectedPlan}
                            billingCycle={billingCycle}
                            onBillingCycleChange={setBillingCycle}
                        />
                    )}
                    {buildType === 'analytics' && (
                        <AnalyticsPlanSelection
                            analyticsBilling={analyticsBilling}
                            isLoadingAnalyticsBilling={isLoadingAnalyticsBilling}
                            selectedPlan={selectedPlan}
                            onSelectPlan={setSelectedPlan}
                            billingCycle={billingCycle}
                            onBillingCycleChange={setBillingCycle}
                        />
                    )}
                </>
            )}

            {/* Website Wizard Steps */}
            {buildType === 'new' && steps.find(s => s.id === currentStep)?.name === "Project Type" && (
                <WebsiteProjectInfo
                    websiteType={websiteType}
                    setWebsiteType={setWebsiteType}
                />
            )}

            {buildType === 'new' && steps.find(s => s.id === currentStep)?.name === "Requirements" && (
                <WebsiteRequirements
                    requirements={requirements}
                    setRequirements={setRequirements}
                    designURL={designURL}
                    setDesignURL={setDesignURL}
                    functionalities={functionalities}
                    functionalityInput={functionalityInput}
                    setFunctionalityInput={setFunctionalityInput}
                    onAddFunctionality={handleAddFunctionality}
                    onRemoveFunctionality={handleRemoveFunctionality}
                    attachments={attachments}
                    onFileChange={handleFileChange}
                    onRemoveAttachment={handleRemoveAttachment}
                />
            )}

            {buildType === 'maintain' && steps.find(s => s.id === currentStep)?.name === "Website Framework" && (
                <MaintainFrameworkStep
                    framework={framework}
                    setFramework={setFramework}
                    customFramework={customFramework}
                    setCustomFramework={setCustomFramework}
                />
            )}

            {buildType === 'maintain' && steps.find(s => s.id === currentStep)?.name === "Credentials" && (
                <MaintainCredentialsStep
                    websiteUrl={websiteUrl}
                    setWebsiteUrl={setWebsiteUrl}
                    loginUrl={loginUrl}
                    setLoginUrl={setLoginUrl}
                    username={username}
                    setUsername={setUsername}
                    password={password}
                    setPassword={setPassword}
                    noCredentials={noCredentials}
                    setNoCredentials={setNoCredentials}
                    otherInfo={otherInfo}
                    setOtherInfo={setOtherInfo}
                    attachments={attachments}
                    handleFileChange={handleFileChange}
                    handleRemoveAttachment={handleRemoveAttachment}
                />
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-4">
                <button
                    onClick={handleBack}
                    disabled={steps[0]?.id === currentStep}
                    className="rounded-md bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Back
                </button>
                {steps.findIndex(s => s.id === currentStep) < steps.length - 1 ? (
                    <button
                        onClick={handleNext}
                        disabled={!canProceedToNextStep()}
                        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-600/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Next Step
                    </button>
                ) : (
                    <button
                        onClick={buildType === 'new' ? handleSubmitWebsite : buildType === 'maintain' ? handleSubmitMaintenance : buildType === 'analytics' ? () => handleAnalyticsCheckout(selectedPlan) : handleNext}
                        disabled={isSubmitting || !canProceedToNextStep()}
                        className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-600/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isSubmitting ? (
                            <>
                                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Submitting...</span>
                            </>
                        ) : (
                            <span>Complete Setup</span>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}
