import eslint from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const LAYERS = ["core", "audio", "youtube", "platform", "ui", "entrypoints"];
const EXTENSION_GLOBALS = ["chrome", "browser"];
const DOM_GLOBALS = ["window", "document", "navigator", "localStorage", "sessionStorage"];

const layer = (name, allowed, globals) => {
  const forbidden = LAYERS.filter((other) => other !== name && !allowed.includes(other));
  return {
    files: [`src/${name}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: `^(@/|(\\.\\./)+)(${forbidden.join("|")})(?=/|$)`,
              message: `${name} may only import: ${allowed.join(", ") || "nothing"}. See docs/standards.md.`,
            },
          ],
        },
      ],
      "no-restricted-globals": ["error", ...globals],
    },
  };
};

export default defineConfig(
  globalIgnores(["dist/", "coverage/", "playwright-report/", "test-results/"]),
  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["eslint.config.js"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { noInlineConfig: true },
    rules: {
      "no-warning-comments": [
        "error",
        { terms: ["todo", "fixme", "hack", "xxx", "eslint-disable"], location: "anywhere" },
      ],
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
      "no-restricted-syntax": [
        "error",
        { selector: "ImportExpression", message: "Use static imports so layer rules apply." },
      ],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-expect-error": true, "ts-nocheck": true },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  { files: ["src/**/*.tsx"], extends: [reactHooks.configs.flat.recommended] },
  { files: ["**/*.js"], extends: [tseslint.configs.disableTypeChecked] },
  layer("core", [], [...EXTENSION_GLOBALS, ...DOM_GLOBALS, "fetch"]),
  layer("audio", ["core"], [...EXTENSION_GLOBALS, ...DOM_GLOBALS, "fetch"]),
  layer("youtube", ["core", "audio"], EXTENSION_GLOBALS),
  layer("platform", ["core"], ["localStorage"]),
  layer("ui", ["core"], EXTENSION_GLOBALS),
  {
    files: ["src/entrypoints/**/*.{ts,tsx}"],
    rules: { "no-restricted-globals": ["error", ...EXTENSION_GLOBALS] },
  },
);
