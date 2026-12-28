// Dev-only lint config. The game is native ES modules (no build step),
// so no-undef catches typos and leftover globals with no allowlist.
export default [
  {
    files: ["src/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        document: "readonly", window: "readonly", localStorage: "readonly",
        setTimeout: "readonly", clearTimeout: "readonly",
        setInterval: "readonly", clearInterval: "readonly",
        requestAnimationFrame: "readonly", cancelAnimationFrame: "readonly",
        matchMedia: "readonly", getComputedStyle: "readonly",
        innerWidth: "readonly", innerHeight: "readonly",
        devicePixelRatio: "readonly", screen: "readonly",
        performance: "readonly", console: "readonly", navigator: "readonly",
      },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["warn", { args: "none" }],
    },
  },
  {
    files: ["tests/**/*.js", "tools/**/*.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs" },
    rules: { "no-undef": "off" },
  },
];
