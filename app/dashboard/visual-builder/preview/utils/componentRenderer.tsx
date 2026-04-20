import React, { ReactNode } from 'react';

interface ComponentNode {
  type: string;
  props?: Record<string, string | undefined>;
  children?: (ComponentNode | string)[];
}

interface RendererOptions {
  // Custom event handlers: { [key: string]: (e: any) => void }
  eventHandlers?: Record<string, Record<string, (e: any) => void>>;
  // Custom className overrides: { [key: string]: string }
  classNameOverrides?: Record<string, string>;
  // Wrapper component for all elements
  wrapper?: React.ComponentType<{ children: ReactNode }>;
}

/**
 * Convert HTML class attribute to React className
 * Pass through other attributes as-is
 */
function convertPropsToReactProps(
  props?: Record<string, string | undefined>,
  options?: RendererOptions
): Record<string, any> {
  if (!props) return {};

  const reactProps: Record<string, any> = {};

  for (const [key, value] of Object.entries(props)) {
    // Convert 'class' to 'className' for React
    if (key === 'class') {
      // Check for className overrides, otherwise use the original
      const elementId = props.id || '';
      const override = options?.classNameOverrides?.[elementId];
      reactProps.className = override || value;
    }
    // Skip event handler attributes (they should be passed separately)
    else if (key.toLowerCase().startsWith('on')) {
      // Event handlers are handled separately through options
      continue;
    }
    // Keep all other attributes as-is (id, href, src, alt, type, etc.)
    else {
      reactProps[key] = value;
    }
  }

  return reactProps;
}

/**
 * Recursively render component JSON to React elements
 * Supports all standard HTML elements with unlimited nesting
 */
export function renderComponent(
  component: ComponentNode | string,
  index?: number,
  options?: RendererOptions
): ReactNode {
  // Handle text nodes
  if (typeof component === 'string') {
    return <React.Fragment key={index}>{component}</React.Fragment>;
  }

  // Handle element nodes
  const { type, props = {}, children = [] } = component;

  // Convert HTML attributes to React props
  const reactProps = convertPropsToReactProps(props, options);

  // Add event handlers if provided
  if (options?.eventHandlers && props.id) {
    const elementHandlers = options.eventHandlers[props.id];
    if (elementHandlers) {
      Object.assign(reactProps, elementHandlers);
    }
  }

  // Create React element with children
  const reactChildren = children.map((child, idx) => renderComponent(child, idx, options));
  const element = React.createElement(type, { ...reactProps, key: index }, ...reactChildren);

  // Wrap element if wrapper provided
  if (options?.wrapper) {
    return <options.wrapper key={index}>{element}</options.wrapper>;
  }

  return element;
}

/**
 * Render multiple root-level components
 */
export function renderComponents(
  components: (ComponentNode | string)[],
  options?: RendererOptions
): ReactNode[] {
  return components.map((component, index) => renderComponent(component, index, options));
}

/**
 * Main component to render a list of components
 * Usage: 
 * <ComponentRenderer components={componentsJson} />
 * 
 * With options:
 * <ComponentRenderer 
 *   components={componentsJson}
 *   eventHandlers={{ 'button-id': { onClick: handleClick } }}
 *   classNameOverrides={{ 'div-id': 'custom-class' }}
 * />
 */
export function ComponentRenderer({
  components,
  eventHandlers,
  classNameOverrides,
  wrapper,
}: {
  components: (ComponentNode | string)[];
  eventHandlers?: Record<string, Record<string, (e: any) => void>>;
  classNameOverrides?: Record<string, string>;
  wrapper?: React.ComponentType<{ children: ReactNode }>;
}): React.ReactElement {
  const options: RendererOptions = {
    eventHandlers,
    classNameOverrides,
    wrapper,
  };

  return (
    <>
      {renderComponents(components, options)}
    </>
  );
}

export default ComponentRenderer;
