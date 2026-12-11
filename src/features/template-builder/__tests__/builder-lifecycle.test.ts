import { act, renderHook } from '@testing-library/react-native';
import { showDialog } from '@/components/ui';
import { useSaveTemplate } from '../use-save-template';
import { useTemplateBuilderStore } from '../use-template-builder-store';

const mockPrevent = jest.fn();
const mockBack = jest.fn();
const mockDispatch = jest.fn();
const mockCreate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  usePreventRemove: (...args: unknown[]) => mockPrevent(...args),
  useNavigation: () => ({ dispatch: mockDispatch }),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
jest.mock('@/components/ui', () => ({
  showDialog: jest.fn(),
  showSuccessMessage: jest.fn(),
  showErrorMessage: jest.fn(),
}));
jest.mock('@/features/auth/use-auth-store', () => ({ useAuthStore: () => 1 }));
jest.mock('../api', () => ({
  useCreateTemplate: () => ({ mutateAsync: mockCreate }),
  useForkTopicSchema: () => ({}),
  useMyTemplates: () => ({}),
  useSetActiveTemplate: () => ({}),
  useUpdateTemplate: () => ({}),
}));

function edit() {
  const editor = useTemplateBuilderStore.getState();
  editor.initBuilder({});
  editor.openAddSection('FRONT');
  editor.saveSectionSettings({ name: 'Draft only', columns: 1, repeatable: false });
  return renderHook(() =>
    useSaveTemplate({
      schemaId: 1,
      loadedTemplate: { id: 7, name: 'Standard' },
      forCreateTopic: true,
    }),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useTemplateBuilderStore.getState().reset();
  useTemplateBuilderStore.getState().setSavedCustomTemplate(null);
});

it('keeps the edit until discard is confirmed, then reopens a clean layout', () => {
  edit();
  const action = { type: 'POP' };
  const [dirty, onLeave] = mockPrevent.mock.lastCall!;
  expect(dirty).toBe(true);
  act(() => onLeave({ data: { action } }));
  expect(useTemplateBuilderStore.getState().isDirty).toBe(true);
  const dialog = jest.mocked(showDialog).mock.lastCall![0];
  act(() => dialog.buttons?.find(button => button.style === 'destructive')?.onPress?.());
  expect(mockDispatch).toHaveBeenCalledWith(action);
  const editor = useTemplateBuilderStore.getState();
  expect(editor.isDirty).toBe(false);
  act(() => editor.initBuilder({}));
  expect(useTemplateBuilderStore.getState().frontSections.map(s => s.name)).not.toContain(
    'Draft only',
  );
});

it('passes the source template on save and keeps only the saved selection for topic creation', async () => {
  mockCreate.mockResolvedValue({ id: 8, schemaId: 2, name: 'B' });
  const { result } = edit();
  await act(async () => result.current.modal.onSaveAsNew('B'));
  expect(mockCreate).toHaveBeenCalledWith(
    expect.objectContaining({ sourceTemplateId: 7, name: 'B' }),
  );
  expect(mockBack).toHaveBeenCalled();
  const editor = useTemplateBuilderStore.getState();
  expect(editor.savedCustomTemplate?.templateId).toBe(8);
  expect(editor.isInitialized).toBe(false);
  expect(editor.frontSections).toEqual([]);
});
