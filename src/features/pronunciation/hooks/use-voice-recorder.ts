import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as React from 'react';
import { translate } from '@/lib/i18n';

const MAX_RECORD_SECONDS = 14;

export type RecordedAudio = {
  uri: string;
  name: string;
  mimeType: string;
};

function fileMetaFromUri(uri: string): { name: string; mimeType: string } {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.wav'))
    return { name: 'speech.wav', mimeType: 'audio/wav' };
  if (lower.endsWith('.webm'))
    return { name: 'speech.webm', mimeType: 'audio/webm' };
  if (lower.endsWith('.3gp'))
    return { name: 'speech.3gp', mimeType: 'audio/3gpp' };
  return { name: 'speech.m4a', mimeType: 'audio/m4a' };
}

export function useVoiceRecorder(onAutoStop?: (audio: RecordedAudio | null) => void) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);
  const [error, setError] = React.useState<string | null>(null);
  const stoppingRef = React.useRef(false);
  const isRecordingRef = React.useRef(false);
  isRecordingRef.current = state.isRecording;

  const durationSec = Math.max(0, Math.round(state.durationMillis / 1000));

  const stopRecording = React.useCallback(async (): Promise<RecordedAudio | null> => {
    if (stoppingRef.current)
      return null;
    stoppingRef.current = true;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      }).catch(() => {});

      if (!uri)
        return null;
      const meta = fileMetaFromUri(uri);
      return { uri, name: meta.name, mimeType: meta.mimeType };
    }
    catch {
      return null;
    }
    finally {
      stoppingRef.current = false;
    }
  }, [recorder]);

  const startRecording = React.useCallback(async () => {
    setError(null);
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        setError(translate('pronunciation.error_permission'));
        return false;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      return true;
    }
    catch {
      setError(translate('pronunciation.error_assess'));
      return false;
    }
  }, [recorder]);

  const cancelRecording = React.useCallback(async () => {
    if (!state.isRecording)
      return;
    try {
      await recorder.stop();
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      }).catch(() => {});
    }
    catch {
      // Ignore cleanup failure when unmounting mid-recording.
    }
  }, [recorder, state.isRecording]);

  React.useEffect(() => {
    if (state.isRecording && state.durationMillis >= MAX_RECORD_SECONDS * 1000 && !stoppingRef.current) {
      void stopRecording().then((audio) => {
        onAutoStop?.(audio);
      });
    }
  }, [state.isRecording, state.durationMillis, stopRecording, onAutoStop]);

  React.useEffect(() => () => {
    // useAudioRecorder's useReleasingSharedObject already releases/stops the native
    // AudioRecorder before this cleanup runs — never touch `recorder` here.
    if (isRecordingRef.current) {
      void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
  }, []);

  return {
    isRecording: state.isRecording,
    durationSec,
    error,
    clearError: () => setError(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
