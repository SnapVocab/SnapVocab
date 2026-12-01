import type { AxiosError } from 'axios';
import type {
  CurriculumResponse,
  DailyFocusResponse,
  LessonItemsPageResponse,
  LessonSetsResponse,
  PronunciationAssessResponse,
} from './types';
import type { ApiResponse } from '@/features/auth/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateProgress } from '@/features/progress/api';
import { client } from '@/lib/api';

export const pronunciationKeys = {
  all: ['pronunciation'] as const,
  curriculum: ['pronunciation', 'curriculum'] as const,
  dailyFocus: ['pronunciation', 'daily-focus'] as const,
  lessonSets: (lessonId: number) =>
    ['pronunciation', 'lesson-sets', lessonId] as const,
  lessonItems: (lessonId: number, page: number, size: number) =>
    ['pronunciation', 'lesson', lessonId, page, size] as const,
};

export function usePronunciationCurriculum() {
  return useQuery<CurriculumResponse, AxiosError>({
    queryKey: pronunciationKeys.curriculum,
    queryFn: async () => {
      const response = await client<ApiResponse<CurriculumResponse>>({
        url: '/api/pronunciation/curriculum',
        method: 'GET',
      });
      return response.data.data;
    },
  });
}

export function usePronunciationDailyFocus() {
  return useQuery<DailyFocusResponse, AxiosError>({
    queryKey: pronunciationKeys.dailyFocus,
    queryFn: async () => {
      const response = await client<ApiResponse<DailyFocusResponse>>({
        url: '/api/pronunciation/daily-focus',
        method: 'GET',
      });
      return response.data.data;
    },
  });
}

export function usePronunciationLessonSets(lessonId: number | null) {
  return useQuery<LessonSetsResponse, AxiosError>({
    queryKey: pronunciationKeys.lessonSets(lessonId ?? 0),
    queryFn: async () => {
      const response = await client<ApiResponse<LessonSetsResponse>>({
        url: `/api/pronunciation/lessons/${lessonId}/sets`,
        method: 'GET',
      });
      return response.data.data;
    },
    enabled: Boolean(lessonId && lessonId > 0),
  });
}

export function usePronunciationLessonItems(
  lessonId: number | null,
  page = 0,
  size = 10,
) {
  return useQuery<LessonItemsPageResponse, AxiosError>({
    queryKey: pronunciationKeys.lessonItems(lessonId ?? 0, page, size),
    queryFn: async () => {
      const response = await client<ApiResponse<LessonItemsPageResponse>>({
        url: `/api/pronunciation/lessons/${lessonId}/items`,
        method: 'GET',
        params: { page, size },
      });
      return response.data.data;
    },
    enabled: Boolean(lessonId && lessonId > 0),
  });
}

export type AssessPronunciationVars = {
  uri: string;
  name: string;
  mimeType: string;
  referenceText: string;
  wordId?: number | null;
  lessonItemId?: number | null;
};

export function useAssessPronunciation() {
  const queryClient = useQueryClient();

  return useMutation<PronunciationAssessResponse, AxiosError<ApiResponse<unknown>>, AssessPronunciationVars>({
    mutationFn: async ({ uri, name, mimeType, referenceText, wordId, lessonItemId }) => {
      const formData = new FormData();
      formData.append('audio', {
        uri,
        name,
        type: mimeType,
      } as unknown as Blob);
      formData.append('referenceText', referenceText);
      if (wordId !== undefined && wordId !== null) {
        formData.append('wordId', String(wordId));
      }
      if (lessonItemId !== undefined && lessonItemId !== null) {
        formData.append('lessonItemId', String(lessonItemId));
      }

      const response = await client<ApiResponse<PronunciationAssessResponse>>({
        url: '/api/pronunciation/assess',
        method: 'POST',
        data: formData,
        timeout: 30000,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pronunciationKeys.curriculum });
      void queryClient.invalidateQueries({ queryKey: pronunciationKeys.dailyFocus });
      void queryClient.invalidateQueries({ queryKey: ['pronunciation', 'lesson-sets'] });
      void queryClient.invalidateQueries({ queryKey: ['pronunciation', 'lesson'] });
      void queryClient.invalidateQueries({ queryKey: ['daily-missions'] });
      void queryClient.invalidateQueries({ queryKey: ['badges'] });
      void queryClient.invalidateQueries({ queryKey: ['gamification', 'xp'] });
      void queryClient.invalidateQueries({ queryKey: ['me'] });
      void invalidateProgress(queryClient);
    },
  });
}
