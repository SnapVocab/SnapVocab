// React Native 0.81 still ships its own clipboard module natively, so copying works on the current dev client
// without a native rebuild. The deep import skips the "Clipboard moved" warning of the `react-native` getter.
// At the next native build, switch to expo-clipboard (the core module will be removed in a later React Native).
import type { ClipboardStatic } from 'react-native/Libraries/Components/Clipboard/Clipboard';

// The typings declare a named export, the module itself exports default.
const Clipboard: ClipboardStatic = require('react-native/Libraries/Components/Clipboard/Clipboard').default;

export function copyText(text: string) {
  Clipboard.setString(text);
}
