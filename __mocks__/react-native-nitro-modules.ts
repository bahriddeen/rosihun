// Jest stand-in for react-native-nitro-modules, which needs the native app to load.
// react-native-mmkv already returns an in-memory store under Jest, but importing it still
// loads this package at the top level. Nothing here is called in tests.
export const NitroModules = {
  createHybridObject: (name: string): never => {
    throw new Error(`Nitro native module "${name}" is not available in Jest`);
  },
};
