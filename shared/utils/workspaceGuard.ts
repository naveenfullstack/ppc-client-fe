import { getUser } from './auth';
import Cookies from 'js-cookie';

export const hasWorkspaces = (): boolean => {
  const user = getUser();
  return (user?.workspaces && user.workspaces.length > 0) ?? false;
};

export const isCreateWorkspacePage = (pathname: string): boolean => {
  return pathname === '/dashboard/create-a-workspace';
};

/**
 * Safely load workspace from cookie and validate it against current user's workspaces
 * Returns the workspace if valid, or the first available workspace if invalid/missing
 * Automatically clears invalid cookies
 */
export const loadSafeWorkspace = (workspaces: any[]): any | null => {
  if (!workspaces || workspaces.length === 0) {
    return null;
  }

  const saved = Cookies.get('pepcut_selected_workspace');
  
  if (saved) {
    try {
      const workspaceData = JSON.parse(saved);
      // Validate that the workspace from cookie exists in current user's workspaces
      const workspace = workspaces.find(w => w.workspaceId === workspaceData.workspaceId);
      
      if (workspace) {
        // Workspace found and valid
        return workspace;
      } else {
        // Workspace not found (user doesn't have access anymore) - clear cookie
        console.warn('Saved workspace not found in current user workspaces, clearing cookie');
        Cookies.remove('pepcut_selected_workspace');
      }
    } catch (e) {
      console.error('Failed to parse saved workspace:', e);
      // Clear invalid cookie
      Cookies.remove('pepcut_selected_workspace');
    }
  }
  
  // Fall back to first workspace and save it
  const firstWorkspace = workspaces[0];
  saveWorkspace(firstWorkspace);
  return firstWorkspace;
};

/**
 * Save workspace to cookie
 */
export const saveWorkspace = (workspace: any): void => {
  if (workspace) {
    Cookies.set('pepcut_selected_workspace', JSON.stringify(workspace), {
      expires: 7,
      path: '/'
    });
  }
};

/**
 * Clear workspace cookie
 */
export const clearWorkspace = (): void => {
  Cookies.remove('pepcut_selected_workspace', { path: '/' });
};
