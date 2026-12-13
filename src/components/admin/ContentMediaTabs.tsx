import { ArrowDown, ArrowUp, Check, Film, ImagePlus, Plus, Sparkles, Star, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { SearchableSelect } from '@/components/admin/SearchableSelect'
import { EmptyState } from '@/components/shared/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  deleteBannerAdmin,
  deleteSocialAdmin,
  deleteTestimonialAdmin,
  fetchTiktokOembed,
  saveBannerAdmin,
  saveSocialAdmin,
  saveTestimonialAdmin,
  setVehicleFeatured,
  uploadSiteMedia,
} from '@/lib/adminContent'
import { mediaUrl } from '@/lib/supabase'
import type {
  AdminVehicleSummaryRow,
  BannerPlacement,
  BannerRow,
  SocialContentRow,
  SocialPlatform,
  TestimonialRow,
} from '@/types/database'

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white'
const cardClass = 'flex flex-col gap-base rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-lg'

export function VideosTab({
  items,
  vehicles,
  onChanged,
}: {
  items: SocialContentRow[]
  vehicles: AdminVehicleSummaryRow[]
  onChanged: () => void
}) {
  const { t } = useTranslation('admin')
  const fileRef = useRef<HTMLInputElement>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [platform, setPlatform] = useState<SocialPlatform>('tiktok')
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [thumbnailPath, setThumbnailPath] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPublished, setIsPublished] = useState(true)
  const [sortOrder, setSortOrder] = useState(items.length)
  const [busy, setBusy] = useState(false)

  const vehicleOptions = vehicles
    .filter((v) => v.status !== 'archived')
    .map((v) => ({ value: v.id, label: `${v.brand_name} ${v.model_name ?? ''} ${v.year ?? ''} (${v.reference})`.trim() }))

  const resetForm = () => {
    setEditingId(null)
    setPlatform('tiktok')
    setUrl('')
    setTitle('')
    setThumbnailPath('')
    setVehicleId('')
    setIsFeatured(false)
    setIsPublished(true)
    setSortOrder(items.length)
  }

  const startEdit = (row: SocialContentRow) => {
    setEditingId(row.id)
    setPlatform(row.platform)
    setUrl(row.url)
    setTitle(row.title ?? '')
    setThumbnailPath(row.thumbnail_path ?? '')
    setVehicleId(row.vehicle_id ?? '')
    setIsFeatured(row.is_featured)
    setIsPublished(row.is_published)
    setSortOrder(row.sort_order)
  }

  const handleOembed = async () => {
    if (!url.trim()) return
    setBusy(true)
    try {
      const res = await fetchTiktokOembed(url.trim())
      if (res.title) setTitle(res.title)
      if (res.thumbnail_url) setThumbnailPath(res.thumbnail_url)
      toast.success(t('content.toasts.oembedLoaded'))
    } catch {
      toast.error(t('content.toasts.oembedFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      const path = await uploadSiteMedia(f, 'social')
      setThumbnailPath(path)
    } catch {
      toast.error(t('content.toasts.uploadFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim()) return
    setBusy(true)
    try {
      await saveSocialAdmin(editingId, {
        platform,
        url: url.trim(),
        title: title.trim() || null,
        thumbnail_path: thumbnailPath.trim() || null,
        vehicle_id: vehicleId || null,
        is_featured: isFeatured,
        is_published: isPublished,
        sort_order: sortOrder,
      })
      resetForm()
      onChanged()
      toast.success(t('content.toasts.saved'))
    } catch {
      toast.error(t('content.toasts.saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-lg">
      <form onSubmit={handleSave} className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">
          {editingId ? t('content.videos.editTitle') : t('content.videos.addTitle')}
        </h2>

        <div className="grid grid-cols-1 gap-base sm:grid-cols-3">
          <div className="flex flex-col gap-xs">
            <label htmlFor="soc-platform" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.videos.platform')}
            </label>
            <select id="soc-platform" className={inputClass} value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatform)}>
              <option value="tiktok">TikTok</option>
              <option value="instagram">Instagram</option>
              <option value="youtube">YouTube</option>
            </select>
          </div>

          <div className="flex flex-col gap-xs sm:col-span-2">
            <label htmlFor="soc-url" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.videos.url')} *
            </label>
            <div className="flex flex-col gap-xs sm:flex-row">
              <input
                id="soc-url"
                type="url"
                dir="ltr"
                required
                className={inputClass}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.tiktok.com/@.../video/..."
              />
              {platform === 'tiktok' && (
                <Button type="button" variant="outline" className="h-12 shrink-0" disabled={busy || !url.trim()} onClick={() => void handleOembed()}>
                  <Sparkles className="size-4" aria-hidden="true" />
                  <span>{t('content.videos.fetchOembed')}</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
          <div className="flex flex-col gap-xs">
            <label htmlFor="soc-title" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.videos.titleField')}
            </label>
            <input id="soc-title" type="text" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="soc-vehicle" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.videos.linkedVehicle')}
            </label>
            <SearchableSelect
              id="soc-vehicle"
              value={vehicleId}
              options={[{ value: '', label: t('content.none') }, ...vehicleOptions]}
              placeholder={t('content.none')}
              searchPlaceholder={t('vehicles.wizard.searchPlaceholder')}
              emptyLabel={t('vehicles.wizard.noMatch')}
              onChange={setVehicleId}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-base">
          <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-4" aria-hidden="true" />
            <span>{t('content.videos.uploadThumb')}</span>
          </Button>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => void handleThumbUpload(e)} />
          {thumbnailPath && (
            <img src={mediaUrl(thumbnailPath, 'site-media') ?? thumbnailPath} alt="" className="h-12 w-20 rounded-sm object-cover" />
          )}

          <label className="inline-flex min-h-11 items-center gap-xs font-label text-label-md text-navy-900 dark:text-white">
            <input type="checkbox" className="size-5 accent-blue-600" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
            <span>{t('content.videos.featured')}</span>
          </label>
          <label className="inline-flex min-h-11 items-center gap-xs font-label text-label-md text-navy-900 dark:text-white">
            <input type="checkbox" className="size-5 accent-blue-600" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
            <span>{t('content.published')}</span>
          </label>
          <div className="flex items-center gap-xs">
            <label htmlFor="soc-order" className="font-label text-label-sm text-graphite-500 dark:text-silver-300">
              {t('content.order')}
            </label>
            <input
              id="soc-order"
              type="number"
              dir="ltr"
              className="h-11 w-20 rounded-sm border border-silver-300 bg-white px-sm text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-sm">
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm}>
              {t('actions.cancel')}
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            <Plus className="size-4" aria-hidden="true" />
            <span>{editingId ? t('actions.save') : t('content.videos.saveBtn')}</span>
          </Button>
        </div>
      </form>

      {items.length === 0 ? (
        <EmptyState icon={Film} title={t('content.videos.emptyTitle')} />
      ) : (
        <div className="flex flex-col gap-sm">
          {items.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-sm rounded border border-silver-300/40 bg-white p-sm dark:border-navy-800 dark:bg-navy-900">
              <div className="flex min-w-0 items-center gap-sm">
                <div className="size-16 shrink-0 overflow-hidden rounded-sm bg-graphite-100 dark:bg-navy-950">
                  {item.thumbnail_path ? (
                    <img src={mediaUrl(item.thumbnail_path, 'site-media') ?? item.thumbnail_path} alt="" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-graphite-500">
                      <Film className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-xs">
                    <Badge variant="neutral">{item.platform.toUpperCase()}</Badge>
                    {item.is_featured && <Badge variant="new">{t('content.videos.featured')}</Badge>}
                    {item.is_demo && <Badge variant="demo">{t('common:badge.demo')}</Badge>}
                  </div>
                  <p className="mt-xs truncate font-label text-label-md font-semibold text-navy-900 dark:text-white">
                    <bdi>{item.title || item.url}</bdi>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-xs">
                <Button type="button" size="sm" variant="outline" className="h-11" onClick={() => startEdit(item)}>
                  {t('vehicles.actions.edit')}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t('content.delete')}
                  onClick={async () => {
                    await deleteSocialAdmin(item.id)
                    onChanged()
                    toast.success(t('content.toasts.deleted'))
                  }}
                >
                  <Trash2 className="size-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export function BannersTab({ items, onChanged }: { items: BannerRow[]; onChanged: () => void }) {
  const { t } = useTranslation('admin')
  const fileRef = useRef<HTMLInputElement>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [titleFr, setTitleFr] = useState('')
  const [titleAr, setTitleAr] = useState('')
  const [imagePath, setImagePath] = useState('')
  const [link, setLink] = useState('')
  const [placement, setPlacement] = useState<BannerPlacement>('hero')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [busy, setBusy] = useState(false)

  const reset = () => {
    setEditingId(null)
    setTitleFr('')
    setTitleAr('')
    setImagePath('')
    setLink('')
    setPlacement('hero')
    setStartsAt('')
    setEndsAt('')
    setIsActive(true)
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      setImagePath(await uploadSiteMedia(f, 'banners'))
    } catch {
      toast.error(t('content.toasts.uploadFailed'))
    } finally {
      setBusy(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!imagePath) {
      toast.error(t('content.banners.imageRequired'))
      return
    }
    setBusy(true)
    try {
      await saveBannerAdmin(editingId, {
        title_fr: titleFr.trim() || null,
        title_ar: titleAr.trim() || null,
        image_path: imagePath,
        link: link.trim() || null,
        placement,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        is_active: isActive,
        sort_order: items.length,
      })
      reset()
      onChanged()
      toast.success(t('content.toasts.saved'))
    } catch {
      toast.error(t('content.toasts.saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-lg">
      <form onSubmit={handleSave} className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.banners.formTitle')}</h2>

        <div className="flex flex-wrap items-center gap-base">
          <Button type="button" variant="outline" className="h-12" disabled={busy} onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-4" aria-hidden="true" />
            <span>{t('content.banners.uploadImage')}</span>
          </Button>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => void handleUpload(e)} />
          {imagePath && <img src={mediaUrl(imagePath, 'site-media') ?? imagePath} alt="" className="h-14 w-28 rounded-sm object-cover" />}
        </div>

        <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-fr" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.titleFr')}
            </label>
            <input id="ban-fr" dir="ltr" className={inputClass} value={titleFr} onChange={(e) => setTitleFr(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-ar" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.titleAr')}
            </label>
            <input id="ban-ar" dir="rtl" className={inputClass} value={titleAr} onChange={(e) => setTitleAr(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-link" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.link')}
            </label>
            <input id="ban-link" dir="ltr" className={inputClass} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/vehicules" />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-place" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.placement')}
            </label>
            <select id="ban-place" className={inputClass} value={placement} onChange={(e) => setPlacement(e.target.value as BannerPlacement)}>
              <option value="hero">Hero</option>
              <option value="home">Accueil</option>
              <option value="catalogue">Catalogue</option>
            </select>
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-start" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.startsAt')}
            </label>
            <input id="ban-start" type="date" dir="ltr" className={inputClass} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="ban-end" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.banners.endsAt')}
            </label>
            <input id="ban-end" type="date" dir="ltr" className={inputClass} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex min-h-11 items-center gap-xs font-label text-label-md text-navy-900 dark:text-white">
            <input type="checkbox" className="size-5 accent-blue-600" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <span>{t('content.banners.active')}</span>
          </label>
          <div className="flex gap-sm">
            {editingId && (
              <Button type="button" variant="outline" onClick={reset}>
                {t('actions.cancel')}
              </Button>
            )}
            <Button type="submit" disabled={busy}>
              <span>{t('actions.save')}</span>
            </Button>
          </div>
        </div>
      </form>

      {items.length === 0 ? (
        <EmptyState title={t('content.banners.emptyTitle')} />
      ) : (
        <div className="flex flex-col gap-sm">
          {items.map((b) => (
            <article key={b.id} className="flex flex-wrap items-center justify-between gap-sm rounded border border-silver-300/40 bg-white p-sm dark:border-navy-800 dark:bg-navy-900">
              <div className="flex min-w-0 items-center gap-sm">
                <img src={mediaUrl(b.image_path, 'site-media') ?? b.image_path} alt="" className="h-14 w-24 rounded-sm object-cover" />
                <div className="min-w-0">
                  <div className="flex items-center gap-xs">
                    <Badge variant={b.is_active ? 'available' : 'neutral'}>{b.placement}</Badge>
                  </div>
                  <p className="mt-xs truncate font-label text-label-md text-navy-900 dark:text-white">{b.title_fr || b.link || b.placement}</p>
                </div>
              </div>
              <div className="flex items-center gap-xs">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    setEditingId(b.id)
                    setTitleFr(b.title_fr ?? '')
                    setTitleAr(b.title_ar ?? '')
                    setImagePath(b.image_path)
                    setLink(b.link ?? '')
                    setPlacement(b.placement)
                    setStartsAt(b.starts_at ? b.starts_at.slice(0, 10) : '')
                    setEndsAt(b.ends_at ? b.ends_at.slice(0, 10) : '')
                    setIsActive(b.is_active)
                  }}
                >
                  {t('vehicles.actions.edit')}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={async () => {
                    await deleteBannerAdmin(b.id)
                    onChanged()
                    toast.success(t('content.toasts.deleted'))
                  }}
                >
                  <Trash2 className="size-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export function FeaturedOrderTab({
  vehicles,
  featuredOrder,
  onSaveOrder,
  onChanged,
}: {
  vehicles: AdminVehicleSummaryRow[]
  featuredOrder: string[]
  onSaveOrder: (ids: string[]) => Promise<void>
  onChanged: () => void
}) {
  const { t } = useTranslation('admin')
  const [addId, setAddId] = useState('')
  const [busy, setBusy] = useState(false)

  const featured = vehicles
    .filter((v) => v.is_featured && v.status !== 'archived' && v.status !== 'sold')
    .sort((a, b) => {
      const ra = featuredOrder.indexOf(a.id)
      const rb = featuredOrder.indexOf(b.id)
      if (ra >= 0 && rb >= 0) return ra - rb
      if (ra >= 0) return -1
      if (rb >= 0) return 1
      return 0
    })

  const nonFeatured = vehicles
    .filter((v) => !v.is_featured && (v.status === 'available' || v.status === 'reserved'))
    .map((v) => ({ value: v.id, label: `${v.brand_name} ${v.model_name ?? ''} ${v.year ?? ''} (${v.reference})`.trim() }))

  const move = async (idx: number, delta: -1 | 1) => {
    const ids = featured.map((v) => v.id)
    const target = idx + delta
    if (target < 0 || target >= ids.length) return
    const [moved] = ids.splice(idx, 1)
    ids.splice(target, 0, moved)
    setBusy(true)
    try {
      await onSaveOrder(ids)
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  const handleAdd = async () => {
    if (!addId) return
    setBusy(true)
    try {
      await setVehicleFeatured(addId, true)
      await onSaveOrder([...featured.map((v) => v.id), addId])
      setAddId('')
      onChanged()
      toast.success(t('content.toasts.saved'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cardClass}>
      <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.featured.title')}</h2>

      <div className="flex flex-col gap-sm sm:flex-row">
        <div className="flex-1">
          <SearchableSelect
            value={addId}
            options={nonFeatured}
            placeholder={t('content.featured.pickVehicle')}
            searchPlaceholder={t('vehicles.wizard.searchPlaceholder')}
            emptyLabel={t('vehicles.wizard.noMatch')}
            onChange={setAddId}
          />
        </div>
        <Button type="button" className="h-12" disabled={!addId || busy} onClick={() => void handleAdd()}>
          <Star className="size-4" aria-hidden="true" />
          <span>{t('content.featured.addBtn')}</span>
        </Button>
      </div>

      {featured.length === 0 ? (
        <EmptyState title={t('content.featured.emptyTitle')} />
      ) : (
        <div className="flex flex-col gap-xs">
          {featured.map((v, idx) => (
            <div key={v.id} className="flex items-center justify-between gap-sm rounded-sm border border-silver-300/50 p-sm dark:border-navy-800">
              <div className="min-w-0">
                <p className="truncate font-label text-label-md font-semibold text-navy-900 dark:text-white">
                  <span className="num">#{idx + 1}</span> · <bdi>{[v.brand_name, v.model_name, v.year].filter(Boolean).join(' ')}</bdi>
                </p>
                <p className="font-label text-label-sm text-graphite-500 tabular-nums dark:text-silver-300">
                  <span className="num">{v.reference}</span>
                </p>
              </div>
              <div className="flex items-center gap-xs">
                <Button type="button" size="icon" variant="outline" disabled={idx === 0 || busy} onClick={() => void move(idx, -1)}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </Button>
                <Button type="button" size="icon" variant="outline" disabled={idx === featured.length - 1 || busy} onClick={() => void move(idx, 1)}>
                  <ArrowDown className="size-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={busy}
                  onClick={async () => {
                    await setVehicleFeatured(v.id, false)
                    await onSaveOrder(featured.filter((x) => x.id !== v.id).map((x) => x.id))
                    onChanged()
                  }}
                >
                  <Trash2 className="size-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function TestimonialsTab({
  items,
  vehicles,
  onChanged,
}: {
  items: TestimonialRow[]
  vehicles: AdminVehicleSummaryRow[]
  onChanged: () => void
}) {
  const { t } = useTranslation('admin')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [authorName, setAuthorName] = useState('')
  const [city, setCity] = useState('')
  const [rating, setRating] = useState(5)
  const [bodyFr, setBodyFr] = useState('')
  const [bodyAr, setBodyAr] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [consentGiven, setConsentGiven] = useState(false)
  const [isPublished, setIsPublished] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const vehicleOptions = vehicles.map((v) => ({
    value: v.id,
    label: `${v.brand_name} ${v.model_name ?? ''} ${v.year ?? ''} (${v.reference})`.trim(),
  }))

  const reset = () => {
    setEditingId(null)
    setAuthorName('')
    setCity('')
    setRating(5)
    setBodyFr('')
    setBodyAr('')
    setVehicleId('')
    setConsentGiven(false)
    setIsPublished(false)
    setErrorMsg(null)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!authorName.trim() || (!bodyFr.trim() && !bodyAr.trim())) {
      setErrorMsg(t('content.testimonials.bodyRequired'))
      return
    }
    if (isPublished && !consentGiven) {
      setErrorMsg(t('content.testimonials.consentRequiredError'))
      return
    }
    setBusy(true)
    try {
      await saveTestimonialAdmin(editingId, {
        author_name: authorName.trim(),
        city: city.trim() || null,
        rating,
        body_fr: bodyFr.trim() || null,
        body_ar: bodyAr.trim() || null,
        vehicle_id: vehicleId || null,
        consent_given: consentGiven,
        is_published: isPublished,
        sort_order: items.length,
      })
      reset()
      onChanged()
      toast.success(t('content.toasts.saved'))
    } catch {
      setErrorMsg(t('content.testimonials.consentRequiredError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-lg">
      <form onSubmit={handleSave} className={cardClass}>
        <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{t('content.testimonials.formTitle')}</h2>

        {errorMsg && (
          <p role="alert" className="rounded-sm border border-danger/50 bg-danger/10 px-md py-sm font-label text-label-md text-danger">
            {errorMsg}
          </p>
        )}

        <div className="grid grid-cols-1 gap-base sm:grid-cols-3">
          <div className="flex flex-col gap-xs">
            <label htmlFor="test-author" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.testimonials.author')} *
            </label>
            <input id="test-author" required className={inputClass} value={authorName} onChange={(e) => setAuthorName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="test-city" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.testimonials.city')}
            </label>
            <input id="test-city" className={inputClass} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Tlemcen" />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="test-rating" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.testimonials.rating')}
            </label>
            <select id="test-rating" className={inputClass} value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
          <div className="flex flex-col gap-xs">
            <label htmlFor="test-fr" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.testimonials.bodyFr')}
            </label>
            <textarea
              id="test-fr"
              dir="ltr"
              rows={3}
              className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              value={bodyFr}
              onChange={(e) => setBodyFr(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label htmlFor="test-ar" className="font-label text-label-md text-navy-900 dark:text-white">
              {t('content.testimonials.bodyAr')}
            </label>
            <textarea
              id="test-ar"
              dir="rtl"
              rows={3}
              className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              value={bodyAr}
              onChange={(e) => setBodyAr(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-xs">
          <label htmlFor="test-veh" className="font-label text-label-md text-navy-900 dark:text-white">
            {t('content.videos.linkedVehicle')}
          </label>
          <SearchableSelect
            id="test-veh"
            value={vehicleId}
            options={[{ value: '', label: t('content.none') }, ...vehicleOptions]}
            placeholder={t('content.none')}
            searchPlaceholder={t('vehicles.wizard.searchPlaceholder')}
            emptyLabel={t('vehicles.wizard.noMatch')}
            onChange={setVehicleId}
          />
        </div>

        <div className="flex flex-col gap-sm border-t border-graphite-100 pt-sm dark:border-navy-800">
          <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
            <input
              type="checkbox"
              className="size-5 accent-blue-600"
              checked={consentGiven}
              onChange={(e) => {
                setConsentGiven(e.target.checked)
                if (!e.target.checked) setIsPublished(false)
              }}
            />
            <span>{t('content.testimonials.consentLabel')}</span>
          </label>

          <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
            <input
              type="checkbox"
              className="size-5 accent-blue-600"
              checked={isPublished}
              onChange={(e) => {
                setIsPublished(e.target.checked)
                if (e.target.checked && !consentGiven) {
                  setErrorMsg(t('content.testimonials.consentRequiredError'))
                } else {
                  setErrorMsg(null)
                }
              }}
            />
            <span>{t('content.testimonials.publishLabel')}</span>
          </label>
        </div>

        <div className="flex justify-end gap-sm">
          {editingId && (
            <Button type="button" variant="outline" onClick={reset}>
              {t('actions.cancel')}
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            <Check className="size-4" aria-hidden="true" />
            <span>{t('actions.save')}</span>
          </Button>
        </div>
      </form>

      {items.length === 0 ? (
        <EmptyState title={t('content.testimonials.emptyTitle')} />
      ) : (
        <div className="flex flex-col gap-sm">
          {items.map((item) => (
            <article key={item.id} className="flex flex-wrap items-center justify-between gap-sm rounded border border-silver-300/40 bg-white p-sm dark:border-navy-800 dark:bg-navy-900">
              <div className="min-w-0">
                <div className="flex items-center gap-xs">
                  <span className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{item.author_name}</span>
                  <Badge variant={item.is_published ? 'available' : 'neutral'}>
                    {item.is_published ? t('content.published') : t('vehicleStatus.draft')}
                  </Badge>
                </div>
                <p className="mt-xs truncate font-body text-body-md text-graphite-700 dark:text-silver-300">{item.body_fr || item.body_ar}</p>
              </div>
              <div className="flex items-center gap-xs">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    setEditingId(item.id)
                    setAuthorName(item.author_name)
                    setCity(item.city ?? '')
                    setRating(item.rating ?? 5)
                    setBodyFr(item.body_fr ?? '')
                    setBodyAr(item.body_ar ?? '')
                    setVehicleId(item.vehicle_id ?? '')
                    setConsentGiven(item.consent_given)
                    setIsPublished(item.is_published)
                  }}
                >
                  {t('vehicles.actions.edit')}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={async () => {
                    await deleteTestimonialAdmin(item.id)
                    onChanged()
                    toast.success(t('content.toasts.deleted'))
                  }}
                >
                  <Trash2 className="size-4 text-danger" aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
