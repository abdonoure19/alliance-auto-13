/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_SITE_URL?: string
  /** 'transform' (Supabase image transformations, default) or 'variants' (pre-generated -480/-960/… WebP files) */
  readonly VITE_IMAGE_MODE?: 'transform' | 'variants'
  /** DEV ONLY, demo fallback without Supabase: test WhatsApp / phone numbers. Ignored in production builds. */
  readonly VITE_DEV_WHATSAPP?: string
  readonly VITE_DEV_PHONE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
