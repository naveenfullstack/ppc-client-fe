import { useCallback } from 'react';
import { useStates } from './useStates';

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
   * Also handles breakpoint-prefixed classes without removing styles from other breakpoints
   */
  const updateStyles = useCallback(
    (options: CentralizedStyleUpdateOptions) => {
      const { getClassBreakpointPrefix, getStateRegexPattern } = useStates();
      
      if (!editorRef?.current) return;

      const editor = editorRef.current;
      const component = editor.getSelected();

      if (!component || component.getId() !== options.elementId) {
        console.warn(`Element with ID ${options.elementId} not found`);
        return;
      }

      let currentClasses: string[] = component.getClasses() || [];
      const updatedClasses = [...currentClasses];

      let currentBpPrefix = options.stylesToAdd.length > 0
        ? getClassBreakpointPrefix(options.stylesToAdd[0])
        : "";

      // If we have no stylesToAdd but need to remove with a prefix, try to find the prefix from existing classes
      if (!currentBpPrefix && options.prefixesToRemove && options.prefixesToRemove.length > 0) {
        const firstPrefixToRemove = options.prefixesToRemove[0];
        // Look for existing class with this prefix and extract its full prefix (including hover/focus/breakpoint)
        const statePrefixPattern = getStateRegexPattern();
        const regexPattern = statePrefixPattern
          ? `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?${statePrefixPattern})?`
          : `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?)?`;
        
        const existingClass = currentClasses.find(cls => {
          const withoutPrefix = cls.replace(new RegExp(regexPattern), '');
          return withoutPrefix.startsWith(`${firstPrefixToRemove}-[`);
        });
        if (existingClass) {
          currentBpPrefix = getClassBreakpointPrefix(existingClass);
        }
      }

      // Step 1: Remove classes by prefix (for bracket styles like mt-[10px])
      // But ONLY remove classes with the SAME breakpoint AND state prefix
      if (options.prefixesToRemove && options.prefixesToRemove.length > 0) {
        options.prefixesToRemove.forEach(prefix => {
          // Build regex to match classes with the current breakpoint prefix + this property prefix
          // This regex accounts for hover/focus prefix
          const prefixPattern = currentBpPrefix
            ? `^${currentBpPrefix.replace(/[[\]]/g, '\\$&')}${prefix}-\\[.*\\]$`
            : `^${prefix}-\\[.*\\]$`;
          const regex = new RegExp(prefixPattern);

          // Also check if we're removing unprefixed versions (for desktop)
          if (!currentBpPrefix) {
            // For desktop, also exclude classes that HAVE breakpoint prefixes
            const filteredClasses = updatedClasses.filter(cls => {
              const isMatchingProperty = regex.test(cls);
              const hasBreakpointPrefix = /^(min-\[|max-\[)/.test(cls);
              return !isMatchingProperty || hasBreakpointPrefix;
            });
            updatedClasses.splice(0, updatedClasses.length, ...filteredClasses);
          } else {
            // For specific breakpoints, only remove classes with that breakpoint prefix
            const filteredClasses = updatedClasses.filter(cls => !regex.test(cls));
            updatedClasses.splice(0, updatedClasses.length, ...filteredClasses);
          }
        });
      }

      // Step 2: Remove simple classes by exact match (for display utilities and prefixed classes)
      if (options.simpleClassesToRemove && options.simpleClassesToRemove.length > 0) {
        options.simpleClassesToRemove.forEach(className => {
          // If the className to remove already has a breakpoint prefix, match exactly
          // Otherwise, only remove if it doesn't have a breakpoint prefix (desktop only)
          const classHasPrefix = /^(min-\[|max-\[|hover:|focus:)/.test(className);

          const index = updatedClasses.findIndex(cls =>
            cls === className && (classHasPrefix || !getClassBreakpointPrefix(cls))
          );
          if (index !== -1) {
            updatedClasses.splice(index, 1);
          }
        });
      }

      // Step 3: Add or replace new styles
      options.stylesToAdd.forEach(newClass => {
        if (newClass.includes('[')) {
          // Bracket-based style: extract prefix and check if it exists with SAME breakpoint prefix
          // First, remove ALL prefixes (breakpoint + state) to get the property prefix
          const statePrefixPattern = getStateRegexPattern();
          const regexPattern = statePrefixPattern
            ? `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?${statePrefixPattern})?`
            : `^(((min-\\[[0-9]+px\\]|max-\\[[0-9]+px\\])(:(min|max)-\\[[0-9]+px\\])?:)?)?`;
          
          const classWithoutAnyPrefix = newClass.replace(new RegExp(regexPattern), '');

          const prefixMatch = classWithoutAnyPrefix.match(/^([a-z]+-?[a-z]*)-\[/);

          if (prefixMatch) {
            const prefix = prefixMatch[1];
            // Build regex that matches ONLY classes with the same complete prefix (including state)
            const prefixPattern = currentBpPrefix
              ? `^${currentBpPrefix.replace(/[[\]]/g, '\\$&')}${prefix}-\\[.*\\]$`
              : `^${prefix}-\\[.*\\]$`;
            const regex = new RegExp(prefixPattern);
            const existingIndex = updatedClasses.findIndex(cls => regex.test(cls));

            if (existingIndex !== -1) {
              // Replace existing class with same breakpoint/state prefix
              updatedClasses[existingIndex] = newClass;
            } else {
              // Add new class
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