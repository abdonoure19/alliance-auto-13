import type { SocialPlatform } from '@/types/database'

export const SOCIAL_PLATFORM_LABEL: Record<SocialPlatform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
}

/**
 * Official embed player URL for a social post, or null when the URL carries no video id
 * (the card then links out). Only ever used once the visitor opens the video dialog.
 */
export function embedUrl(platform: SocialPlatform, url: string): string | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (platform === 'tiktok') {
    const id = u.pathname.match(/\/video\/(\d{6,})/)?.[1]
    return id ? `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0&description=0` : null
  }
  if (platform === 'youtube') {
    const id =
      u.searchParams.get('v') ??
      u.pathname.match(/^\/(?:shorts|embed)\/([\w-]{6,})/)?.[1] ??
      (u.hostname.endsWith('youtu.be') ? u.pathname.slice(1) : null)
    return id && /^[\w-]{6,}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` : null
  }
  const code = u.pathname.match(/^\/(?:p|reel)\/([\w-]+)/)?.[1]
  return code ? `https://www.instagram.com/p/${code}/embed` : null
}
