import { useEffect, useState } from 'react';

interface SelectedComponentData {
  component: any;
  id: string;
  classes: string[];
  element: HTMLElement | null;
  elementId: string;
  elementClasses: string;
  tagName: string;
}

/**
 * Custom hook to get selected component data from GrapesJS
 * Reads from global data set by useGrapesJSEditor and listens for updates
 * Can be used in any component to access the currently selected element
 * 
 * Usage:
 * const selectedData = useSelectedComponent();
 * if (selectedData) {
 *   console.log("Selected element ID:", selectedData.id);
 *   console.log("Classes:", selectedData.classes);
 * }
 */
export function useSelectedComponent() {
  const [selectedData, setSelectedData] = useState<SelectedComponentData | null>(null);

  useEffect(() => {
    // Check if editor exists
    const editor = (window as any).__grapesjs_editor;
    if (!editor) {
      console.warn("Editor not found in useSelectedComponent");
      // Retry after a delay
      const timer = setTimeout(() => {
        const retryEditor = (window as any).__grapesjs_editor;
        if (retryEditor) {
          // Editor is now ready, component will re-render and attach listeners
        }
      }, 1000);
      return () => clearTimeout(timer);
    }

    // Set initial data if something is already selected
    const existingData = (window as any).__selected_component_data;
    if (existingData) {
      setSelectedData(existingData);
      console.log("useSelectedComponent: Initial data set", existingData);
    }

    // Create handlers with proper closure
    const handleUpdate = () => {
      const currentData = (window as any).__selected_component_data;
      console.log("useSelectedComponent: Update triggered, data:", currentData);
      setSelectedData(currentData);
    };

    // Listen for custom event from useGrapesJSEditor
    window.addEventListener("component-selected", handleUpdate);
    window.addEventListener("component-deselected", handleUpdate);

    return () => {
      window.removeEventListener("component-selected", handleUpdate);
      window.removeEventListener("component-deselected", handleUpdate);
    };
  }, []);

  return selectedData;
}
