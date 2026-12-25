import { client } from '@/lib/api';
import { cardMediaUrl, maxMediaBytes, uploadCardMedia } from '../card-media';
import { putFileToStorage } from '../upload';

jest.mock('@/lib/api', () => ({ client: jest.fn() }));
jest.mock('../upload', () => ({ putFileToStorage: jest.fn() }));

const file = { name: 'bank.mp3', uri: 'file:///bank.mp3', size: 2048 };
const key = 'cards/42/audio/bank.mp3';
const signed = { uploadUrl: 'https://storage/put', objectName: key, contentType: 'audio/mpeg' };

beforeEach(() => jest.clearAllMocks());

it('uploads directly and returns only the key for the form', async () => {
  (client as unknown as jest.Mock).mockResolvedValueOnce({ data: { data: signed } });
  await expect(uploadCardMedia('AUDIO', file)).resolves.toBe(key);
  expect(client).toHaveBeenCalledWith({
    url: '/api/storage/cards/upload-url',
    method: 'POST',
    data: { type: 'AUDIO', fileName: file.name, size: file.size },
  });
  expect(putFileToStorage).toHaveBeenCalledWith(signed.uploadUrl, file.uri, signed.contentType);
});

it('does not return a key when PUT fails or sign an oversized file', async () => {
  (client as unknown as jest.Mock).mockResolvedValueOnce({ data: { data: signed } });
  jest.mocked(putFileToStorage).mockRejectedValueOnce(new Error('PUT failed'));
  await expect(uploadCardMedia('AUDIO', file)).rejects.toThrow('PUT failed');
  await expect(uploadCardMedia('IMAGE', { ...file, size: maxMediaBytes + 1 })).rejects.toThrow();
  expect(client).toHaveBeenCalledTimes(1);
});

it('keeps legacy URLs and requests a signed URL only for private keys', async () => {
  const url = 'https://storage/get';
  await expect(cardMediaUrl(url)).resolves.toBe(url);
  expect(client).not.toHaveBeenCalled();
  (client as unknown as jest.Mock).mockResolvedValueOnce({ data: { data: { url } } });
  await expect(cardMediaUrl(key)).resolves.toBe(url);
  expect(client).toHaveBeenCalledWith({
    url: '/api/storage/cards/download-url',
    method: 'POST',
    data: { objectKey: key },
  });
});
