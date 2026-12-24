/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ADMIN_USERNAME?: string;
  readonly VITE_ADMIN_PASSWORD?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SUPABASE_BUCKET?: string;
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string;
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string;
  readonly VITE_IMGBB_API_KEY?: string;
  readonly VITE_CUSTOM_API_URL?: string;
  readonly VITE_CUSTOM_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
