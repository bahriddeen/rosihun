// NativeWind setup: https://www.nativewind.dev/docs/getting-started/installation
// babel-preset-expo adds the Reanimated/Worklets plugin automatically.
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
