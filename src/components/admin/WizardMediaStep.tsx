import { AlertTriangle, ArrowDown, ArrowUp, Camera, Film, Link2, Star, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import type { VehicleImage, VehicleVideo } from '@/lib/data/types'
import type { ImageWarning, ProcessedVehicleImage } from '@/lib/imageProcessor'
import { mediaUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { MIN_PUBLISH_PHOTOS } from '@/lib/vehicle/publishValidation'

export interface PendingPhoto {
  localId: string
  processed: ProcessedVehicleImage
  previewUrl: string
  is_cover: boolean
  warnings: ImageWarning[]
}

export interface UploadingPhoto {
  localId: string
  name: string
  progress: number
}

export type WizardPhotoItem =
  | { kind: 'saved'; id: string; url: string; width: number | null; height: number | null; is_cover: boolean; warnings: ImageWarning[]; raw: VehicleImage }
  | { kind: 'pending'; id: string; url: string; width: number; height: number; is_cover: boolean; warnings: ImageWarning[]; raw: PendingPhoto }

const MAX_VIDEO_BYTES = 100 * 1024 * 1024

export function WizardMediaStep({
  photos,
  uploading,
  videos,
  onSelectFiles,
  onSetCover,
  onReorder,
  onDeletePhoto,
  onUploadVideo,
  onAddVideoLink,
  onDeleteVideo,
}: {
  photos: WizardPhotoItem[]
  uploading: UploadingPhoto[]
  videos: VehicleVideo[]
  onSelectFiles: (files: FileList) => Promise<void>
  onSetCover: (item: WizardPhotoItem) => Promise<void>
  onReorder: (fromIdx: number, toIdx: number) => Promise<void>
  onDeletePhoto: (item: WizardPhotoItem) => Promise<void>
  onUploadVideo: (file: File) => Promise<void>
  onAddVideoLink: (kind: 'tiktok' | 'youtube', url: string) => Promise<void>
  onDeleteVideo: (video: VehicleVideo) => Promise<void>
}) {
  const { t } = useTranslation('admin')
  const photoInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [videoKind, setVideoKind] = useState<'tiktok' | 'youtube'>('tiktok')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoError, setVideoError] = useState<string | null>(null)

  const handleVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_VIDEO_BYTES) {
      setVideoError(t('vehicles.wizard.videoTooLarge'))
      return
    }
    setVideoError(null)
    await onUploadVideo(file)
  }

  const handleAddLink = async () => {
    const trimmed = videoUrl.trim()
    if (!trimmed) return
    try {
      new URL(trimmed)
    } catch {
      setVideoError(t('vehicles.wizard.videoUrlInvalid'))
      return
    }
    setVideoError(null)
    await onAddVideoLink(videoKind, trimmed)
    setVideoUrl('')
  }

  return (
    <div className="flex flex-col gap-lg">
      {/* Upload zone */}
      <div className="flex flex-col gap-sm rounded border border-dashed border-blue-600/50 bg-white p-base dark:border-blue-500/40 dark:bg-navy-900">
        <div className="flex flex-col gap-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('vehicles.wizard.photosTitle')}</h3>
            <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('vehicles.wizard.photosHint')}</p>
          </div>
          <Button
            type="button"
            variant="default"
            className="h-12 shrink-0"
            onClick={() => photoInputRef.current?.click()}
          >
            <Camera className="size-5" aria-hidden="true" />
            <span>{t('vehicles.wizard.addPhotos')}</span>
          </Button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                void onSelectFiles(e.target.files)
              }
              e.target.value = ''
            }}
          />
        </div>

        {photos.length < MIN_PUBLISH_PHOTOS && (
          <p className="inline-flex items-center gap-xs rounded-sm bg-warning/15 px-md py-sm font-label text-label-md text-navy-900 dark:text-white">
            <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden="true" />
            <span>{t('vehicles.wizard.minPhotosWarn', { current: photos.length, min: MIN_PUBLISH_PHOTOS })}</span>
          </p>
        )}

        {uploading.length > 0 && (
          <div className="flex flex-col gap-xs">
            {uploading.map((u) => (
              <div key={u.localId} className="flex flex-col gap-xs rounded-sm bg-graphite-100 p-sm dark:bg-navy-950">
                <div className="flex items-center justify-between font-label text-label-sm text-navy-900 dark:text-white">
                  <span className="truncate">{u.name}</span>
                  <span className="num">{u.progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-silver-300/40">
                  <div className="h-full bg-blue-600 transition-all" style={{ width: `${u.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Photos grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-sm sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((item, idx) => {
            const lowRes = item.warnings.includes('low_resolution') || (item.width != null && item.width < 1200)
            const tooDark = item.warnings.includes('too_dark')
            return (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx != null && dragIdx !== idx) {
                    void onReorder(dragIdx, idx)
                  }
                  setDragIdx(null)
                }}
                className={cn(
                  'flex flex-col gap-xs rounded border bg-white p-sm dark:bg-navy-900',
                  item.is_cover ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-silver-300/50 dark:border-navy-800',
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-graphite-100 dark:bg-navy-950">
                  <img src={item.url} alt="" className="size-full object-cover" />
                  <span className="absolute start-xs top-xs rounded-sm bg-navy-950/80 px-sm py-0.5 font-label text-label-sm text-white tabular-nums">
                    <span className="num">#{idx + 1}</span>
                  </span>
                  {item.is_cover && (
                    <span className="absolute end-xs top-xs inline-flex items-center gap-xs rounded-sm bg-blue-600 px-sm py-0.5 font-label text-label-sm text-white">
                      <Star className="size-3.5 fill-current" aria-hidden="true" />
                      {t('vehicles.wizard.coverBadge')}
                    </span>
                  )}
                </div>

                {(lowRes || tooDark) && (
                  <p className="inline-flex items-center gap-xs font-label text-label-sm text-warning">
                    <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {lowRes ? t('vehicles.wizard.lowResolutionWarn') : ''}
                      {lowRes && tooDark ? ' · ' : ''}
                      {tooDark ? t('vehicles.wizard.tooDarkWarn') : ''}
                    </span>
                  </p>
                )}

                <div className="flex items-center justify-between gap-xs">
                  <Button
                    type="button"
                    size="sm"
                    variant={item.is_cover ? 'default' : 'outline'}
                    className="h-11 flex-1"
                    onClick={() => void onSetCover(item)}
                  >
                    <Star className={cn('size-4', item.is_cover && 'fill-current')} aria-hidden="true" />
                    <span>{t('vehicles.wizard.setCover')}</span>
                  </Button>

                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={idx === 0}
                    aria-label={t('vehicles.wizard.moveUp')}
                    onClick={() => void onReorder(idx, idx - 1)}
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={idx === photos.length - 1}
                    aria-label={t('vehicles.wizard.moveDown')}
                    onClick={() => void onReorder(idx, idx + 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={t('vehicles.wizard.deletePhoto')}
                    onClick={() => void onDeletePhoto(item)}
                  >
                    <Trash2 className="size-4 text-danger" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Optional videos */}
      <div className="flex flex-col gap-base rounded border border-silver-300/50 bg-white p-base dark:border-navy-800 dark:bg-navy-900">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div>
            <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">{t('vehicles.wizard.videosTitle')}</h3>
            <p className="font-label text-label-sm text-graphite-500 dark:text-silver-300">{t('vehicles.wizard.videosHint')}</p>
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={() => videoInputRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" />
            <span>{t('vehicles.wizard.uploadMp4')}</span>
          </Button>
          <input ref={videoInputRef} type="file" accept="video/mp4" className="sr-only" onChange={(e) => void handleVideoFile(e)} />
        </div>

        <div className="flex flex-col gap-sm sm:flex-row">
          <select
            value={videoKind}
            onChange={(e) => setVideoKind(e.target.value as 'tiktok' | 'youtube')}
            aria-label={t('vehicles.wizard.videoPlatform')}
            className="h-12 rounded-sm border border-silver-300 bg-white px-md font-label text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
          >
            <option value="tiktok">TikTok</option>
            <option value="youtube">YouTube</option>
          </select>
          <input
            type="url"
            dir="ltr"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.tiktok.com/@.../video/..."
            className="h-12 flex-1 rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white"
          />
          <Button type="button" variant="secondary" className="h-12" onClick={() => void handleAddLink()}>
            <Link2 className="size-4" aria-hidden="true" />
            <span>{t('vehicles.wizard.addVideoLink')}</span>
          </Button>
        </div>

        {videoError && <p className="font-label text-label-sm text-danger">{videoError}</p>}

        {videos.length > 0 && (
          <ul className="flex flex-col divide-y divide-graphite-100 dark:divide-navy-800">
            {videos.map((vid) => (
              <li key={vid.id} className="flex items-center justify-between gap-sm py-sm">
                <div className="flex min-w-0 items-center gap-sm">
                  <Film className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
                  <span className="truncate font-label text-label-md text-navy-900 dark:text-white">
                    {vid.kind.toUpperCase()} — <bdi>{vid.url ?? mediaUrl(vid.storage_path) ?? ''}</bdi>
                  </span>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t('vehicles.wizard.deleteVideo')}
                  onClick={() => void onDeleteVideo(vid)}
                >
                  <Trash2 className="size-4 text-danger" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
