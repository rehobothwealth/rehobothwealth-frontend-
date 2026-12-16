'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { BrandLogo } from '@/components/brand/logo';
import { ErrorState } from '@/components/shared/error-state';
import { Spinner } from '@/components/shared/loading';
import { Button } from '@/components/ui/button';
import { UNAUTHENTICATED_SESSION, useSessionQuery } from '@/features/authentication/use-session';
import { sanitizeNextPath } from '@/features/authentication/redirect';
import { SESSION_EXPIRED_EVENT } from '@/lib/api/client';
import { queryKeys } from '@/lib/query/keys';
import type { SessionResponse } from '@/types/api';

interface AuthContextValue {
  session: SessionResponse;
  refetchSession: () => Promise<unknown>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthGate');
  }
  return context;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const sessionQuery = useSessionQuery();
  const expiredRef = useRef(false);

  const redirectToConnect = useCallback(
    (reason?: string) => {
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const fullPath = `${pathname}${search}`;
      const next = sanitizeNextPath(fullPath);
      const params = new URLSearchParams();
      if (reason) {
        params.set('reason', reason);
      }
      params.set('next', next);
      router.replace(`/connect-wallet?${params.toString()}`);
    },
    [pathname, router],
  );

  useEffect(() => {
    function handleSessionExpired() {
      if (expiredRef.current) {
        return;
      }
      expiredRef.current = true;
      void queryClient.cancelQueries();
      queryClient.clear();
      queryClient.setQueryData(queryKeys.session, UNAUTHENTICATED_SESSION);
      redirectToConnect('session-expired');
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, [queryClient, redirectToConnect]);

  const data = sessionQuery.data;

  useEffect(() => {
    if (data?.authenticated) {
      expiredRef.current = false;
      return;
    }
    if (data && !data.authenticated) {
      redirectToConnect();
    }
  }, [data, redirectToConnect]);

  const value = useMemo<AuthContextValue | null>(() => {
    if (!sessionQuery.data?.authenticated) {
      return null;
    }
    return {
      session: sessionQuery.data,
      refetchSession: sessionQuery.refetch,
    };
  }, [sessionQuery.data, sessionQuery.refetch]);

  if (sessionQuery.isPending && !sessionQuery.data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6">
        <BrandLogo href="/" />
        <Spinner label="Verifying your session…" />
      </div>
    );
  }

  if (sessionQuery.isError && !sessionQuery.data) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6">
        <BrandLogo href="/" />
        <div className="w-full max-w-md">
          <ErrorState
            title="Session check failed"
            error={sessionQuery.error}
            onRetry={() => void sessionQuery.refetch()}
            retrying={sessionQuery.isFetching}
          />
        </div>
        <Button variant="outline" asChild>
          <Link href="/">Return home</Link>
        </Button>
      </div>
    );
  }

  if (!value) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6">
        <BrandLogo href="/" />
        <Spinner label="Redirecting to wallet connection…" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
