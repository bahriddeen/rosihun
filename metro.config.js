// Sentry's Expo Metro config (adds debug IDs for source maps) wrapped by NativeWind.
// https://www.nativewind.dev/docs/getting-started/installation
const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const { withNativeWind } = require('nativewind/metro');

const config = getSentryExpoConfig(__dirname);

// The content database (content/content.db, built by `npm run content:build`) is bundled as an asset.
config.resolver.assetExts.push('db');

module.exports = withNativeWind(config, { input: './global.css' });
