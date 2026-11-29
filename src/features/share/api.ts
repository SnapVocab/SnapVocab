import type { AxiosError } from 'axios';
import type { ApiResponse } from '@/features/auth/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client } from '@/lib/api';

/** The owner's view of sharing; `code` ("SV-K7QM-4XPA") is null while sharing is off. */
export type ShareStatus = {
  active: boolean;
  code: string | null;
  includeImages: boolean;
  importCount: number;
  createdAt: string | null;
};

/** What a code shares. `ownerName` is a first name only. `importedCollectionId`: the learner's existing copy. */
export type SharePreview = {
  code: string;
  collectionName: string;
  ownerName: string | null;
  topicCount: number;
  cardCount: number;
  includeImages: boolean;
  ownCollection: boolean;
  importedCollectionId: number | null;
};

export type ShareImportResult = {
  collectionId: number;
  collectionName: string;
  topicCount: number;
  cardCount: number;
};

export type ShareErrorCode
  = | 'COLLECTION_NOT_SHAREABLE'
    | 'SHARE_NOT_FOUND'
    | 'SHARE_CODE_INVALID'
    | 'SHARE_OWN_COLLECTION'
    | 'SHARE_ALREADY_IMPORTED'
    | 'SHARE_TOO_LARGE'
    | 'SHARE_TOO_MANY_ATTEMPTS';

type ShareErrorBody = { error?: ShareErrorCode; data?: { collectionId?: number; limit?: number } };
export type ShareError = AxiosError<ShareErrorBody>;

export function shareErrorCode(error: unknown): ShareErrorCode | null {
  return (error as ShareError | null)?.response?.data?.error ?? null;
}

/** The learner's existing copy, sent with SHARE_ALREADY_IMPORTED. */
export function existingCopyId(error: unknown): number | null {
  return (error as ShareError | null)?.response?.data?.data?.collectionId ?? null;
}

const shareKey = (collectionId: number) => ['collection-share', collectionId] as const;

export function useShareStatus(collectionId: number, enabled = true) {
  return useQuery<ShareStatus, ShareError>({
    queryKey: shareKey(collectionId),
    queryFn: async () => (await client<ApiResponse<ShareStatus>>({
      url: `/api/collections/${collectionId}/share`,
      method: 'GET',
    })).data.data,
    enabled,
  });
}

/** Turns sharing on (a new code when it was off), or changes the image choice, or turns it off. */
export function useShareSettings(collectionId: number) {
  const queryClient = useQueryClient();
  const onSuccess = (status: ShareStatus) => queryClient.setQueryData(shareKey(collectionId), status);
  const enable = useMutation<ShareStatus, ShareError, { includeImages: boolean }>({
    mutationFn: async body => (await client<ApiResponse<ShareStatus>>({
      url: `/api/collections/${collectionId}/share`,
      method: 'POST',
      data: body,
    })).data.data,
    onSuccess,
  });
  const update = useMutation<ShareStatus, ShareError, { includeImages: boolean }>({
    mutationFn: async body => (await client<ApiResponse<ShareStatus>>({
      url: `/api/collections/${collectionId}/share`,
      method: 'PATCH',
      data: body,
    })).data.data,
    onSuccess,
  });
  const disable = useMutation<void, ShareError, void>({
    mutationFn: async () => {
      await client({ url: `/api/collections/${collectionId}/share`, method: 'DELETE' });
    },
    onSuccess: () => queryClient.setQueryData<ShareStatus>(shareKey(collectionId), {
      active: false,
      code: null,
      includeImages: false,
      importCount: 0,
      createdAt: null,
    }),
  });
  return { enable, update, disable };
}

export function useSharePreview() {
  return useMutation<SharePreview, ShareError, string>({
    mutationFn: async code => (await client<ApiResponse<SharePreview>>({
      url: '/api/shares/preview',
      method: 'GET',
      params: { code },
    })).data.data,
  });
}

/** Copying a big collection can outlast the default 15s timeout. */
export const IMPORT_TIMEOUT_MS = 120_000;

export function useImportShare() {
  const queryClient = useQueryClient();
  return useMutation<ShareImportResult, ShareError, string>({
    mutationFn: async code => (await client<ApiResponse<ShareImportResult>>({
      url: '/api/shares/import',
      method: 'POST',
      data: { code },
      timeout: IMPORT_TIMEOUT_MS,
    })).data.data,
    // Never resend on its own: a timed-out import may still be running on the server.
    retry: false,
    onSuccess: () => {
      // The new collection and its words show up across the app.
      void queryClient.invalidateQueries({ queryKey: ['collections'] });
      void queryClient.invalidateQueries({ queryKey: ['quiz-available-topics'] });
    },
  });
}
