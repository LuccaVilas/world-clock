/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the World Clock API, without trailing slash. Empty uses the same origin. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
