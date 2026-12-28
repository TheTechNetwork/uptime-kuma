import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { defineConfig, globalIgnores, includeIgnoreFile } from "eslint/config";
import prettier from "eslint-config-prettier/flat";
import jsdoc from "eslint-plugin-jsdoc";
import vue from "eslint-plugin-vue";
import vueScopedCss from "eslint-plugin-vue-scoped-css";
import globals from "globals";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";
import vueParser from "vue-eslint-parser";

export default defineConfig([
    includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url))),
    globalIgnores(["test/*.js", "server/modules/*"]),
    js.configs.recommended,
    ...vue.configs["flat/recommended"],
    ...vueScopedCss.configs.recommended,
    jsdoc.configs["flat/recommended-error"],
    // Disables ESLint formatting rules that conflict with Prettier
    prettier,
    {
        plugins: {
            "@typescript-eslint": tsPlugin,
        },
        languageOptions: {
            parser: vueParser,
            parserOptions: {
                parser: tsParser,
                sourceType: "module",
            },
            globals: {
                ...globals.browser,
                ...globals.commonjs,
                ...globals.es2020,
                ...globals.node,
            },
        },
        rules: {
            yoda: "error",
            eqeqeq: ["warn", "smart"],
            camelcase: [
                "warn",
                {
                    properties: "never",
                    ignoreImports: true,
                },
            ],
            "no-unused-vars": [
                "warn",
                {
                    args: "none",
                    caughtErrors: "none",
                },
            ],
            "vue/max-attributes-per-line": "off",
            "vue/singleline-html-element-content-newline": "off",
            "vue/html-self-closing": "off",
            "vue/require-component-is": "off", // not allow is="style" https://github.com/vuejs/eslint-plugin-vue/issues/462#issuecomment-430234675
            "vue/attribute-hyphenation": "off", // This change noNL to "no-n-l" unexpectedly
            "vue/multi-word-component-names": "off",
            "vue-scoped-css/no-unused-selector": "warn",
            curly: "error",
            "no-var": "error",
            "no-throw-literal": "error",
            "no-constant-condition": [
                "error",
                {
                    checkLoops: false,
                },
            ],
            //"no-console": "warn",
            "no-extra-boolean-cast": "off",
            "no-unneeded-ternary": "error",
            //"prefer-template": "error",
            "no-empty": [
                "error",
                {
                    allowEmptyCatch: true,
                },
            ],
            "no-control-regex": "off",
            "one-var": ["error", "never"],
            "max-statements-per-line": ["error", { max: 1 }],
            "jsdoc/check-tag-names": [
                "error",
                {
                    definedTags: ["link"],
                },
            ],
            "jsdoc/no-undefined-types": "off",
            "jsdoc/no-defaults": ["error", { noOptionalParamNames: true }],
            "jsdoc/require-throws": "warn",
            "jsdoc/require-jsdoc": [
                "error",
                {
                    require: {
                        FunctionDeclaration: true,
                        MethodDefinition: true,
                    },
                },
            ],
            "jsdoc/no-blank-block-descriptions": "error",
            "jsdoc/require-returns-description": "warn",
            "jsdoc/require-returns-check": ["error", { reportMissingReturnForUndefinedTypes: false }],
            "jsdoc/require-returns": [
                "warn",
                {
                    forceRequireReturn: true,
                    forceReturnsWithAsync: true,
                },
            ],
            "jsdoc/require-param-type": "warn",
            "jsdoc/require-param-description": "warn",
            // Newer recommended rules the code base does not follow yet
            "no-useless-assignment": "off",
            "preserve-caught-error": "off",
            "jsdoc/reject-any-type": "off",
            "jsdoc/reject-function-type": "off",
            "jsdoc/require-throws-type": "off",
            "jsdoc/ts-no-empty-object-type": "off",
        },
    },
    // Override for TypeScript
    {
        files: ["**/*.ts"],
        extends: [tsPlugin.configs["flat/recommended"]],
        rules: {
            "jsdoc/require-returns-type": "off",
            "jsdoc/require-returns": [
                "warn",
                {
                    forceRequireReturn: false,
                    forceReturnsWithAsync: false,
                },
            ],
            "jsdoc/require-param-type": "off",
            "@typescript-eslint/no-explicit-any": "off",
            "@typescript-eslint/ban-ts-comment": "off",
            "prefer-const": "off",
            "@typescript-eslint/no-unused-vars": "warn",
            eqeqeq: "off",
        },
    },
    // Backend: no `any`
    {
        files: ["server/**/*.ts"],
        rules: {
            "@typescript-eslint/no-explicit-any": "error",
        },
    },
]);
