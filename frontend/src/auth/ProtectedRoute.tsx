import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { can, type Permission } from './permissions';
import type { ReactNode } from 'react';
import type { Role } from '../types';

interface Props {
  children: ReactNode;
  roles?: Role[];
  permission?: Permission;
  condition?: 'LDPS' | 'ROUTINE';
}

export function ProtectedRoute({ children, roles, permission, condition }: Props) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-slate-500">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    return <AccessDenied message="Your role does not have access to this page." />;
  }
  if (permission && !can(user, permission)) {
    return <AccessDenied message="Your role does not have access to this page." />;
  }
  if (condition && user.role === 'HEADTEACHER' && user.schoolCondition !== condition) {
    return <AccessDenied message={`This page is for ${condition === 'LDPS' ? 'LDPS' : 'routine practice'} headteachers only.`} />;
  }
  return <>{children}</>;
}

function AccessDenied({ message }: { message: string }) {
  return (
    <div className="p-8 text-center">
      <h2 className="text-lg font-semibold text-red-700">403 — Access denied</h2>
      <p className="text-sm text-slate-500 mt-2">{message}</p>
    </div>
  );
}