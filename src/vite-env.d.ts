declare module '*.css';
declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.svg';
declare module '*.webp';

interface ImportMetaEnv {
  readonly VITE_GOOGLE_FORM_RESPONDER_ID?: string;
  readonly VITE_GOOGLE_FORM_ENTRY_IDS?: string;
  readonly VITE_GOOGLE_FORM_ID?: string;
  readonly [key: string]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
