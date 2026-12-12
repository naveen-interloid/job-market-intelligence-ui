# Job Market Intelligence UI

## Configuration

Set `VITE_API_BASE_URL` to the absolute HTTP(S) URL of the API, including its
versioned prefix (for example, `http://localhost:8000/api/v1`), before starting
the app or creating a production build. Copy `.env.example` to `.env` and update
the URL for your environment. Do not put credentials or secrets in Vite
environment variables; values prefixed with `VITE_` are included in the client
bundle.

Set `VITE_PREFECT_API_BASE_URL` to the Prefect API base URL as well. Since both
API clients use browser-managed cookies, use HTTPS for non-local hosts. For
production, prefer serving the UI and APIs on the same site (for example,
separate HTTPS subdomains under one registrable domain) to avoid third-party
cookie restrictions.

Cookie attributes and credentialed CORS must be configured by the API or
identity provider, not by this frontend. Use `HttpOnly` and `Secure` session
cookies; choose `SameSite=Lax` or `Strict` when the deployment permits it. Only
use `SameSite=None; Secure` when cross-site requests are required. Credentialed
CORS must allow the exact UI origin and credentials; never combine credentials
with a wildcard origin. Do not store session identifiers or bearer tokens in
`localStorage` or `sessionStorage`.

## Development

Install dependencies with `npm install`, then start the app with `npm run dev`.
Run checks with `npm run lint` and `npm run build`.

The project uses React, TypeScript, and Vite.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
