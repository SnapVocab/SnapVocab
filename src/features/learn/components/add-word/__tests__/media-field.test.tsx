import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as React from 'react';
import { uploadCardMedia } from '@/lib/storage/card-media';
import { MediaField } from '../media-field';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));
jest.mock('@/lib/storage/card-media', () => ({
  uploadCardMedia: jest.fn(),
  uploadKey: ['upload'],
}));
jest.mock('@/features/card-renderer/components/card-media', () => ({ CardMedia: () => null }));
jest.mock('@/components/ui', () => {
  const { Text, Pressable } = jest.requireActual('react-native');
  return { Text, Pressable };
});

async function setup(type: 'IMAGE' | 'AUDIO') {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } });
  const onChange = jest.fn();
  render(
    <QueryClientProvider client={client}>
      <MediaField type={type} value="cards/1/audio/old.mp3" onChange={onChange} label="Media" />
    </QueryClientProvider>,
  );
  await act(async () => {
    fireEvent.press(
      screen.getByText(
        type === 'IMAGE' ? 'learn.add_word.pick_image' : 'learn.add_word.pick_audio',
      ),
    );
    await new Promise(resolve => setTimeout(resolve, 0));
  });
  return { client, onChange };
}

beforeEach(() => jest.clearAllMocks());

it('leaves the previous recording unchanged on cancel', async () => {
  jest
    .mocked(DocumentPicker.getDocumentAsync)
    .mockResolvedValueOnce({ canceled: true, assets: null });
  const { client, onChange } = await setup('AUDIO');
  await waitFor(() =>
    expect(DocumentPicker.getDocumentAsync).toHaveBeenCalledWith({
      type: 'audio/*',
      copyToCacheDirectory: true,
    }),
  );
  await waitFor(() => expect(client.isMutating()).toBe(0));
  expect(uploadCardMedia).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
});

it('passes only the uploaded image key to the form and supports removal', async () => {
  const file = { uri: 'file:///bank.png', name: 'bank.png', size: 120, lastModified: 1 };
  jest
    .mocked(DocumentPicker.getDocumentAsync)
    .mockResolvedValueOnce({ canceled: false, assets: [file] });
  jest.mocked(uploadCardMedia).mockResolvedValueOnce('cards/1/image/bank.png');
  const { onChange } = await setup('IMAGE');
  await waitFor(() => expect(onChange).toHaveBeenCalledWith('cards/1/image/bank.png'));
  expect(uploadCardMedia).toHaveBeenCalledWith('IMAGE', file);
  fireEvent.press(screen.getByText('learn.add_word.media_remove'));
  expect(onChange).toHaveBeenLastCalledWith('');
});
