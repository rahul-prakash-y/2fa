const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);

// Firebase v9+ use .mjs files, which Metro needs help resolving in some environments
config.resolver.sourceExts.push('mjs');

module.exports = config;
