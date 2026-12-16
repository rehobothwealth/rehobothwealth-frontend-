'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchSession } from '@/lib/api/client';
import { queryKeys } from '@/lib/query/keys';
import type { SessionResponse } from '@/types/api';

export const UNAUTHENTICATED_SESSION: SessionResponse = {
  authenticated: false,
  user: null,
  wallet: null,
};

export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: ({ signal }) => fetchSession(signal),
    staleTime: 30_000,
    retry: false,
  });
}
