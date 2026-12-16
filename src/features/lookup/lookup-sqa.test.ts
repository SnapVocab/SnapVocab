import { useQuery } from '@tanstack/react-query';
import { client } from '@/lib/api';
import { useWordById, useWordLookup, useWordSuggestions } from './api';

jest.mock('@tanstack/react-query', () => ({ useQuery: jest.fn(o => o) }));
jest.mock('@/lib/api', () => ({ client: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(client).mockResolvedValue({ data: { data: { id: 7 } } });
});

test('blank suggestion and lookup queries stay disabled', () => {
  useWordSuggestions({ q: '  ' });
  useWordLookup('  ');
  expect((useQuery as jest.Mock).mock.calls.map(([o]) => o.enabled)).toEqual([false, false]);
});
test('missing word identifiers stay disabled', () => {
  [undefined, null, ''].forEach(id => useWordById(id));
  expect((useQuery as jest.Mock).mock.calls.map(([o]) => o.enabled)).toEqual([false, false, false]);
});
test('lookup sends the word to GET and unwraps the data envelope', async () => {
  useWordLookup('ship');
  const opts = (useQuery as jest.Mock).mock.calls[0][0];
  expect(opts.enabled).toBe(true);
  expect(await opts.queryFn()).toEqual({ id: 7 });
  expect(client).toHaveBeenCalledWith({
    url: '/api/words/lookup',
    method: 'GET',
    params: { q: 'ship' },
  });
});
test('word details use the selected id and a distinct cache key', async () => {
  useWordById(7);
  const opts = (useQuery as jest.Mock).mock.calls[0][0];
  expect(opts.queryKey).toEqual(['word', 7]);
  await opts.queryFn();
  expect(client).toHaveBeenCalledWith({ url: '/api/words/7', method: 'GET' });
});
