export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/** Native share sheet when available, otherwise copy the link. */
export async function shareLink(data: { title: string; text?: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(data.url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
