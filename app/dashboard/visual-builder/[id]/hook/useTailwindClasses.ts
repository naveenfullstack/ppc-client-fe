import { useCallback } from 'react';

interface TailwindUpdateOptions {
  elementId: string;
  classesToUpdate?: { prefix: string; value: string }[]; 
  // e.g. { prefix: 'mt', value: '10px' }
}

interface CentralizedStyleUpdateOptions {
  elementId: string;
  stylesToAdd: string[]; // e.g. ['pt-[4px]', 'pb-[4px]', 'pr-[4px]', 'pl-[4px]']
  prefixesToRemove?: string[]; // e.g. ['pt', 'pb', 'pr', 'pl'] - removes all classes starting with these prefixes
  simpleClassesToRemove?: string[]; // e.g. ['block', 'flex', 'grid', 'hidden', 'inline', 'inline-block'] - removes exact matching classes
}

export function useTailwindClasses(editorRef: any) {
  const updateTailwindClasses = useCallback(
    (options: TailwindUpdateOptions) => {
      if (!editorRef?.current) return;

      const editor = editorRef.current;
      let component = editor.getSelected();

      if (!component || component.getId() !== options.elementId) {
        console.warn(`Element with ID ${options.elementId} not found`);
        return;
      }

      let currentClasses: string[] = component.getClasses() || [];

      const updatedClasses = [...currentClasses];

      options.classesToUpdate?.forEach(({ prefix, value }) => {
        const regex = new RegExp(`^${prefix}-\\[.*\\]$`);

        // Find existing class index
        const existingIndex = updatedClasses.findIndex(cls => regex.test(cls));

        const newClass = `${prefix}-[${value}]`;

        if (existingIndex !== -1) {
          // ✅ Replace existing
          updatedClasses[existingIndex] = newClass;
        } else {
          // ✅ Add new
          updatedClasses.push(newClass);
        }
      });

      // Remove duplicates
      const finalClasses = Array.from(new Set(updatedClasses));

      component.setClass(finalClasses);

      console.log('Updated classes:', finalClasses);
    },
    [editorRef]
  );

  /**
   * Centralized style update function
   * Handles both bracket-based styles (mt-[10px]) and simple classes (block, flex)
   */
  const updateStyles = useCallback(
    (options: CentralizedStyleUpdateOptions) => {
      if (!editorRef?.current) return;

      const editor = editorRef.current;
      const component = editor.getSelected();

      if (!component || component.getId() !== options.elementId) {
        console.warn(`Element with ID ${options.elementId} not found`);
        return;
      }

      let currentClasses: string[] = component.getClasses() || [];
      const updatedClasses = [...currentClasses];

      // Step 1: Remove classes by prefix (for bracket styles like mt-[10px])
      if (options.prefixesToRemove && options.prefixesToRemove.length > 0) {
        options.prefixesToRemove.forEach(prefix => {
          const regex = new RegExp(`^${prefix}-\\[.*\\]$`);
          const filteredClasses = updatedClasses.filter(cls => !regex.test(cls));
          updatedClasses.splice(0, updatedClasses.length, ...filteredClasses);
        });
      }

      // Step 2: Remove simple classes by exact match (for display utilities)
      if (options.simpleClassesToRemove && options.simpleClassesToRemove.length > 0) {
        options.simpleClassesToRemove.forEach(className => {
          const index = updatedClasses.indexOf(className);
          if (index !== -1) {
            updatedClasses.splice(index, 1);
          }
        });
      }

      // Step 3: Add or replace new styles
      options.stylesToAdd.forEach(newClass => {
        if (newClass.includes('[')) {
          // Bracket-based style: extract prefix and check if it exists
          const prefixMatch = newClass.match(/^([a-z]+-?[a-z]*)-\[/);
          if (prefixMatch) {
            const prefix = prefixMatch[1];
            const regex = new RegExp(`^${prefix}-\\[.*\\]$`);
            const existingIndex = updatedClasses.findIndex(cls => regex.test(cls));

            if (existingIndex !== -1) {
              // Replace existing
              updatedClasses[existingIndex] = newClass;
            } else {
              // Add new
              updatedClasses.push(newClass);
            }
          }
        } else {
          // Simple class name
          if (!updatedClasses.includes(newClass)) {
            updatedClasses.push(newClass);
          }
        }
      });

      // Remove duplicates
      const finalClasses = Array.from(new Set(updatedClasses));

      component.setClass(finalClasses);
      console.log('Updated classes:', finalClasses);
    },
    [editorRef]
  );

  const getTailwindClasses = useCallback(
    (elementId: string): string[] => {
      if (!editorRef?.current) return [];

      const component = editorRef.current.getSelected();

      if (!component || component.getId() !== elementId) return [];

      return component.getClasses() || [];
    },
    [editorRef]
  );

  return {
    updateTailwindClasses,
    getTailwindClasses,
    updateStyles, // Centralized style update function
  };
}