import type { ApiResponse } from '@/features/auth/api';
import { client } from '@/lib/api';
import { putFileToStorage } from './upload';

export type MediaType = 'IMAGE' | 'AUDIO';
export const uploadKey = ['upload-card-media'];
export const maxMediaBytes = 10 * 1024 * 1024;

type Upload = { uploadUrl: string; objectName: string; contentType: string };
type FileInfo = { uri: string; name: string; size?: number };

export async function uploadCardMedia(type: MediaType, file: FileInfo) {
  const size = file.size ?? (await (await fetch(file.uri)).blob()).size;
  if (size <= 0 || size > maxMediaBytes) throw new Error('Invalid media size');
  const response = await client<ApiResponse<Upload>>({
    url: '/api/storage/cards/upload-url',
    method: 'POST',
    data: { type, fileName: file.name, size },
  });
  const { uploadUrl, objectName, contentType } = response.data.data;
  await putFileToStorage(uploadUrl, file.uri, contentType);
  return objectName;
}

export async function cardMediaUrl(objectKey: string) {
  if (!objectKey.startsWith('cards/')) return objectKey;
  const response = await client<ApiResponse<{ url: string }>>({
    url: '/api/storage/cards/download-url',
    method: 'POST',
    data: { objectKey },
  });
  return response.data.data.url;
}
