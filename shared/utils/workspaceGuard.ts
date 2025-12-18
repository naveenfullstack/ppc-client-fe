import { getUser } from './auth';

export const hasWorkspaces = (): boolean => {
  const user = getUser();
  return (user?.workspaces && user.workspaces.length > 0) ?? false;
};

export const isCreateWorkspacePage = (pathname: string): boolean => {
  return pathname === '/dashboard/create-a-workspace';
};
