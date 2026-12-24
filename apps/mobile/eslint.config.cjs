const { fixupConfigRules } = require("@eslint/compat");
const expo = require("eslint-config-expo/flat");

// Expo's React rules still use the pre-ESLint 10 context API.
module.exports = fixupConfigRules(expo);
