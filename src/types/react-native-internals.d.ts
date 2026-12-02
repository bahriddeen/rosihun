// React Native's own module behind the `useWindowDimensions` export. The test helper
// (src/test-utils/render.tsx) spies on it to set the window size; React Native ships no types for the path.
declare module 'react-native/Libraries/Utilities/useWindowDimensions' {
  import type { ScaledSize } from 'react-native';

  export default function useWindowDimensions(): ScaledSize;
}
