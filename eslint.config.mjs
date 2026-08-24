import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTypescript,
  {
    ignores: [
      ".agents/**",
      ".codex/**",
      ".edge-test/**",
      ".next/**",
      "build/**",
      "dist/**",
      "models/**",
      "next-env.d.ts",
      "node_modules/**",
      "out/**",
      "scripts/**/__pycache__/**"
    ]
  }
];

export default eslintConfig;
