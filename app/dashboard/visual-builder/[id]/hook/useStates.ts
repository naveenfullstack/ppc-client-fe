/**
 * Centralized state management for style editor
 * Define all available states here. Adding/removing states is done in one place.
 */

export interface StateConfig {
    id: string;
    label: string;
    prefix: string; // The prefix to add to classes (e.g., "hover:", "focus:")
}

// Define all available states
export const AVAILABLE_STATES: StateConfig[] = [
    {
        id: "state",
        label: "State",
        prefix: "",
    },
    {
        id: "hover",
        label: "Hover",
        prefix: "hover:",
    },
    {
        id: "focus",
        label: "Focus",
        prefix: "focus:",
    },
];

/**
 * Hook to manage state-related utilities
 */
export function useStates() {
    /**
     * Get the state prefix for a given state ID
     * e.g., "hover" -> "hover:", "state" -> ""
     */
    const getStatePrefix = (stateId: string): string => {
        const state = AVAILABLE_STATES.find(s => s.id === stateId);
        return state?.prefix || "";
    };

    /**
     * Generate breakpoint prefix including state
     * Handles breakpoints (min-[Xpx], max-[Xpx]) and states (hover:, focus:)
     */
    const getBreakpointPrefix = (breakpoint?: any, stateType: string = "state"): string => {
        let prefix = "";

        if (!breakpoint || breakpoint.id === "desktop") {
            prefix = "";
        } else {
            const conditions = [];
            if (breakpoint.minWidth) conditions.push(`min-[${breakpoint.minWidth}px]`);
            if (breakpoint.maxWidth) conditions.push(`max-[${breakpoint.maxWidth}px]`);
            prefix = conditions.length > 0 ? `${conditions.join(":")}:` : "";
        }

        // Add state prefix if selected
        const statePrefix = getStatePrefix(stateType);
        if (statePrefix) {
            prefix += statePrefix;
        }

        return prefix;
    };

    /**
     * Build regex pattern for filtering/matching classes with state prefixes
     * Returns pattern that matches all state prefixes
     */
    const getStateRegexPattern = (): string => {
        const statePrefixes = AVAILABLE_STATES
            .filter(s => s.prefix) // Skip empty prefixes
            .map(s => s.prefix.replace(/:$/, "")) // Remove trailing colon
            .join("|");
        return statePrefixes ? `(${statePrefixes}):` : "";
    };

    /**
     * Check if a class has any state prefix
     */
    const hasStatePrefix = (className: string): boolean => {
        const pattern = getStateRegexPattern();
        if (!pattern) return false;
        const regex = new RegExp(`^${pattern}`);
        return regex.test(className);
    };

    /**
     * Extract the breakpoint prefix from a class (including state)
     * Handles: "hover:pt-[10px]", "focus:pt-[10px]", "max-[798px]:hover:pt-[10px]", "pt-[10px]"
     */
    const getClassBreakpointPrefix = (className: string): string => {
        // Match: (optional-breakpoint):(optional-state):
        const statePrefixPattern = getStateRegexPattern();
        const pattern = statePrefixPattern
            ? `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?${statePrefixPattern})?`
            : `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?)?`;
        const match = className.match(new RegExp(pattern));
        return match ? match[0] : "";
    };

    /**
     * Generate regex for filtering classes by breakpoint and state
     * Used in style components to filter displayed classes
     */
    const generateFilterRegex = (stateType: string = "state"): RegExp => {
        const statePrefixes = AVAILABLE_STATES
            .filter(s => s.prefix && s.id !== stateType) // All state prefixes except current state
            .map(s => s.prefix.replace(/:$/, "")) // Remove trailing colon
            .join("|");

        // Pattern to exclude: min-[, max-[, hover:, focus:, etc.
        const excludePattern = statePrefixes
            ? `(min-\\[|max-\\[|${statePrefixes}:)`
            : "(min-\\[|max-\\[)";

        return new RegExp(`^${excludePattern}`);
    };

    return {
        getStatePrefix,
        getBreakpointPrefix,
        getStateRegexPattern,
        hasStatePrefix,
        getClassBreakpointPrefix,
        generateFilterRegex,
        AVAILABLE_STATES,
    };
}
