/** A binary file as base64 text, put into a script by the build (carryBytes in vite.config.ts). */
declare module '*?carried' { const text: string; export default text }
interface ImportMeta { readonly env: { readonly PROD: boolean; readonly DEV: boolean } & Record<string, unknown> }
