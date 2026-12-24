import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended,
  { files: ["**/*.{ts,mjs}"], rules: {
    "no-constant-condition": "error",
    "no-unreachable": "error",
    "no-dupe-keys": "error",
    "no-unsafe-finally": "error",
  } },
];
