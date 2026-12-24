module.exports = {
  preset: "@react-native/jest-preset",
  testMatch: ["<rootDir>/tests/**/*.test.tsx"],
  transform: {
    "^.+\\.[jt]sx?$": ["babel-jest", { presets: ["@react-native/babel-preset"] }],
  },
  transformIgnorePatterns: ["node_modules/(?!\\.pnpm/|react-native/|@react-native/|react-native-safe-area-context/)"],
};
