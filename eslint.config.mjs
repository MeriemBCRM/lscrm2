import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/types/database.generated.ts",
  ]),
  {
    rules: {
      // Base UI's composition API is `render`, not Radix's `asChild`. Every
      // `asChild` site in the original codebase was a structurally broken
      // control (nested interactive elements, lost click handlers).
      "no-restricted-syntax": [
        "warn",
        {
          selector: "JSXAttribute[name.name='asChild']",
          message:
            "Base UI does not implement `asChild` (that's Radix). Use the `render` prop instead.",
        },
        {
          selector:
            "Literal[value=/\\b(bg|text|border|ring|fill|stroke|from|via|to|decoration|outline|divide|caret|accent)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|[1-9]00|950)\\b/]",
          message:
            "No raw Tailwind palette colors outside src/app/globals.css. Use a semantic token (bg-primary, text-muted-foreground, ...).",
        },
      ],
    },
  },
]);

export default eslintConfig;
