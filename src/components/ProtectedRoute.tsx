import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-[#2563EB]" />
        <p className="text-sm font-medium">Verificando tu sesión segura...</p>
      </div>
    );
  }

  if (!user) {
    const params = new URLSearchParams(location.search);
    params.set('redirect', location.pathname);
    return <Navigate to={`/auth?${params.toString()}`} replace />;
  }

  return <>{children}</>;
}
