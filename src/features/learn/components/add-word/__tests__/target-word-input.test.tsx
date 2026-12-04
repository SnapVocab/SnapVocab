import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { useWordSuggestions } from '@/features/lookup/api';
import { TargetWordInput } from '../target-word-input';

jest.mock('@/features/lookup/api', () => ({ useWordSuggestions: jest.fn() }));
jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));
jest.mock('@/components/ui/surface', () => ({
  useSurface: jest.fn(() => ({ action: '#000', text: '#000', textMuted: '#666' })),
}));
jest.mock('@/components/ui/icons', () => ({ SearchIcon: () => null }));
jest.mock('@/components/ui', () => {
  const RN = require('react-native');
  return {
    Pressable: RN.Pressable,
    Text: RN.Text,
    Input: ({ rightIcon, ...props }: { rightIcon?: React.ReactNode }) => (
      <RN.View>
        <RN.TextInput {...props} />
        {rightIcon}
      </RN.View>
    ),
  };
});

function Harness({ onPick }: { onPick: (word: string, wordId?: number) => void }) {
  const [value, setValue] = React.useState('');
  return <TargetWordInput label="Word" value={value} onChange={setValue} onPick={onPick} />;
}

describe('the target word field', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(useWordSuggestions).mockReturnValue({ data: { data: [{ id: 15, word: 'apple' }, { id: 16, word: 'applied' }] } } as unknown as ReturnType<typeof useWordSuggestions>);
  });
  afterEach(() => jest.useRealTimers());

  it('suggests dictionary words while typing and fills from the one picked', () => {
    const onPick = jest.fn();
    render(<Harness onPick={onPick} />);
    const input = screen.getByTestId('add-word-target');
    fireEvent(input, 'focus');
    fireEvent.changeText(input, 'app');
    act(() => jest.advanceTimersByTime(300));

    expect(screen.getByTestId('add-word-suggestions')).toBeTruthy();
    fireEvent.press(screen.getByText('apple'));
    expect(onPick).toHaveBeenCalledWith('apple', 15);
    // Picked: the list closes until the learner types something else.
    expect(screen.queryByTestId('add-word-suggestions')).toBeNull();
  });

  it('looks up what was typed with the search button', () => {
    const onPick = jest.fn();
    render(<Harness onPick={onPick} />);
    fireEvent.changeText(screen.getByTestId('add-word-target'), 'mug ');
    fireEvent.press(screen.getByTestId('add-word-lookup'));
    expect(onPick).toHaveBeenCalledWith('mug', undefined);
  });
});
