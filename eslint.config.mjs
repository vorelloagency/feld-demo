import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "scripts/**", ".agents/**"]),
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    ignores: ["lib/gsap/**", "**/*.motion.ts", "lib/scroll/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "gsap",
              message:
                "Importa GSAP únicamente en lib/gsap/** o archivos *.motion.ts.",
            },
            {
              name: "@gsap/react",
              message:
                "Usa useMotion desde @/lib/gsap/use-motion en archivos *.motion.ts.",
            },
            {
              name: "@/lib/gsap/register",
              message:
                "Importa @/lib/gsap/register únicamente en lib/gsap/** o archivos *.motion.ts.",
            },
          ],
          patterns: [
            {
              group: ["gsap/*"],
              message:
                "Importa plugins de GSAP únicamente en lib/gsap/** o archivos *.motion.ts.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
