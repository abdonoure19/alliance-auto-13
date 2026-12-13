import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Plus,
  Save,
  Send,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'

import { SearchableSelect } from '@/components/admin/SearchableSelect'
import { WizardConsignmentFields } from '@/components/admin/WizardConsignmentFields'
import {
  type PendingPhoto,
  type UploadingPhoto,
  type WizardPhotoItem,
  WizardMediaStep,
} from '@/components/admin/WizardMediaStep'
import { ErrorState } from '@/components/shared/States'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import {
  addBrandModel,
  addVehicleVideoLink,
  deleteVehicleImage,
  deleteVehicleVideo,
  fetchAdminVehicle,
  fetchAdminVehicleFormOptions,
  reorderVehicleImages,
  saveVehicleDraft,
  setVehicleCover,
  uploadVehicleImageFile,
  uploadVehicleVideoFile,
  type AdminVehicleInput,
} from '@/lib/data/adminVehicles'
import type { FeatureLite, ModelLite, VehicleImage, VehicleVideo } from '@/lib/data/types'
import { blobToDataUrl, processVehicleImage, type ImageWarning } from '@/lib/imageProcessor'
import { formatNumber, millionsLabel, toMillions } from '@/lib/price'
import { isSupabaseConfigured, mediaUrl } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import {
  validateVehicleForPublish,
  type PublishValidationError,
  type WizardStepNumber,
} from '@/lib/vehicle/publishValidation'
import type {
  BodyType,
  CommissionType,
  FeatureCategory,
  Fuel,
  InspectionPoint,
  OwnershipType,
  PriceType,
  Transmission,
  VehicleCondition,
  VehicleOrigin,
  VehicleStatus,
} from '@/types/database'

const FUELS: Fuel[] = ['essence', 'diesel', 'gpl', 'hybride', 'electrique']
const TRANSMISSIONS: Transmission[] = ['manuelle', 'automatique']
const BODY_TYPES: BodyType[] = ['citadine', 'compacte', 'berline', 'suv', 'break', 'monospace', 'pickup', 'utilitaire', 'coupe', 'cabriolet']
const ORIGINS: VehicleOrigin[] = ['local', 'import', 'other']
const FEATURE_CATS: FeatureCategory[] = ['safety', 'comfort', 'multimedia', 'exterior']

const PRESET_INSPECTION_KEYS = [
  'engine',
  'gearbox',
  'bodywork',
  'mileageVerified',
  'documents',
  'airConditioning',
  'tires',
] as const

const inputClass =
  'h-12 w-full rounded-sm border border-silver-300 bg-white px-md font-body text-body-md text-navy-900 placeholder:text-graphite-500 focus-visible:border-blue-600 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-600/20 dark:border-navy-800 dark:bg-navy-950 dark:text-white dark:placeholder:text-silver-300'

interface WizardFormState {
  brand_id: string
  model_id: string
  version: string
  year: string
  condition: VehicleCondition
  mileage_km: string
  fuel: Fuel | ''
  transmission: Transmission | ''
  body_type: BodyType | ''
  power_hp: string
  engine: string
  color_ext: string
  color_int: string
  doors: string
  seats: string
  origin: VehicleOrigin | ''
  first_hand: boolean
  wilaya_code: string
  price_type: PriceType
  price_dzd: string
  ownership_type: OwnershipType
  seller_customer_id: string
  mandate_expires_at: string
  seller_net_price_dzd: string
  commission_type: CommissionType
  commission_value: string
  marketing_fee_dzd: string
  featureIds: string[]
  inspection_points: InspectionPoint[]
  description_fr: string
  description_ar: string
  is_featured: boolean
}

const DEFAULT_FORM: WizardFormState = {
  brand_id: '',
  model_id: '',
  version: '',
  year: String(new Date().getFullYear()),
  condition: 'used',
  mileage_km: '',
  fuel: '',
  transmission: '',
  body_type: '',
  power_hp: '',
  engine: '',
  color_ext: '',
  color_int: '',
  doors: '',
  seats: '',
  origin: '',
  first_hand: false,
  wilaya_code: '',
  price_type: 'negotiable',
  price_dzd: '',
  ownership_type: 'own_stock',
  seller_customer_id: '',
  mandate_expires_at: '',
  seller_net_price_dzd: '',
  commission_type: 'percentage',
  commission_value: '4',
  marketing_fee_dzd: '0',
  featureIds: [],
  inspection_points: [],
  description_fr: '',
  description_ar: '',
  is_featured: false,
}

export default function AdminVehicleWizardPage() {
  const { id: routeId } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { t } = useTranslation(['admin', 'common'])
  const { can, language } = useAdminAuth()

  const canManageModels = can('vehicles:create')

  const [vehicleId, setVehicleId] = useState<string | null>(routeId ?? null)
  const [reference, setReference] = useState<string | null>(null)
  const [currentStatus, setCurrentStatus] = useState<VehicleStatus>('draft')
  const [step, setStep] = useState<WizardStepNumber>(1)
  const [form, setForm] = useState<WizardFormState>(DEFAULT_FORM)
  const [savedImages, setSavedImages] = useState<VehicleImage[]>([])
  const [savedWarnings, setSavedWarnings] = useState<Record<string, ImageWarning[]>>({})
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([])
  const [uploading, setUploading] = useState<UploadingPhoto[]>([])
  const [videos, setVideos] = useState<VehicleVideo[]>([])
  const [extraModels, setExtraModels] = useState<ModelLite[]>([])
  const [saving, setSaving] = useState(false)
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)
  const [publishErrors, setPublishErrors] = useState<PublishValidationError[]>([])
  const [addModelOpen, setAddModelOpen] = useState(false)
  const [newModelName, setNewModelName] = useState('')
  const [newModelBody, setNewModelBody] = useState<BodyType | ''>('')
  const [customPointLabel, setCustomPointLabel] = useState('')
  const initializedRef = useRef<string | null>(null)

  const optionsQuery = useQuery({
    queryKey: ['admin', 'vehicle-form-options'],
    queryFn: fetchAdminVehicleFormOptions,
  })

  const detailQuery = useQuery({
    queryKey: ['admin', 'vehicle', routeId ?? 'new'],
    enabled: Boolean(routeId),
    queryFn: () => fetchAdminVehicle(routeId!),
  })

  useEffect(() => {
    if (!routeId) {
      if (initializedRef.current !== 'new') {
        initializedRef.current = 'new'
        setVehicleId(null)
        setReference(null)
        setCurrentStatus('draft')
        setForm(DEFAULT_FORM)
        setSavedImages([])
        setPendingPhotos([])
        setVideos([])
      }
      return
    }
    const d = detailQuery.data
    if (!d || initializedRef.current === d.vehicle.id) return
    initializedRef.current = d.vehicle.id
    const v = d.vehicle
    setVehicleId(v.id)
    setReference(v.reference)
    setCurrentStatus(v.status)
    setSavedImages(d.images)
    setVideos(d.videos)
    setForm({
      brand_id: v.brand_id,
      model_id: v.model_id ?? '',
      version: v.version ?? '',
      year: v.year != null ? String(v.year) : '',
      condition: v.condition ?? 'used',
      mileage_km: v.mileage_km != null ? String(v.mileage_km) : '',
      fuel: v.fuel ?? '',
      transmission: v.transmission ?? '',
      body_type: v.body_type ?? '',
      power_hp: v.power_hp != null ? String(v.power_hp) : '',
      engine: v.engine ?? '',
      color_ext: v.color_ext ?? '',
      color_int: v.color_int ?? '',
      doors: v.doors != null ? String(v.doors) : '',
      seats: v.seats != null ? String(v.seats) : '',
      origin: v.origin ?? '',
      first_hand: Boolean(v.first_hand),
      wilaya_code: v.wilaya_code ?? '',
      price_type: v.price_type,
      price_dzd: v.price_dzd != null ? String(v.price_dzd) : '',
      ownership_type: v.ownership_type ?? 'own_stock',
      seller_customer_id: v.seller_customer_id ?? '',
      mandate_expires_at: v.mandate_expires_at ? v.mandate_expires_at.slice(0, 10) : '',
      seller_net_price_dzd: v.seller_net_price_dzd != null ? String(v.seller_net_price_dzd) : '',
      commission_type: v.commission_type ?? 'percentage',
      commission_value: v.commission_value != null ? String(v.commission_value) : '4',
      marketing_fee_dzd: v.marketing_fee_dzd != null ? String(v.marketing_fee_dzd) : '0',
      featureIds: d.featureIds,
      inspection_points: d.vehicle.inspection_points ?? [],
      description_fr: v.description_fr ?? '',
      description_ar: v.description_ar ?? '',
      is_featured: v.is_featured,
    })
  }, [detailQuery.data, routeId])

  const allModels = useMemo(() => {
    const base = optionsQuery.data?.models ?? []
    const seen = new Set(base.map((m) => m.id))
    return [...base, ...extraModels.filter((m) => !seen.has(m.id))]
  }, [extraModels, optionsQuery.data?.models])

  const brandModels = useMemo(() => allModels.filter((m) => m.brand_id === form.brand_id), [allModels, form.brand_id])

  const photoItems: WizardPhotoItem[] = useMemo(() => {
    if (vehicleId) {
      return savedImages.map((img) => ({
        kind: 'saved',
        id: img.id,
        url: mediaUrl(img.storage_path) ?? '',
        width: img.width,
        height: img.height,
        is_cover: img.is_cover,
        warnings: savedWarnings[img.id] ?? (img.width != null && img.width < 1200 ? ['low_resolution'] : []),
        raw: img,
      }))
    }
    return pendingPhotos.map((p) => ({
      kind: 'pending',
      id: p.localId,
      url: p.previewUrl,
      width: p.processed.width,
      height: p.processed.height,
      is_cover: p.is_cover,
      warnings: p.warnings,
      raw: p,
    }))
  }, [pendingPhotos, savedImages, savedWarnings, vehicleId])

  const toNumOrNull = (s: string) => {
    const n = Number(s.trim())
    return s.trim() !== '' && Number.isFinite(n) ? Math.round(n) : null
  }

  const buildPayload = (statusOverride?: VehicleStatus): AdminVehicleInput => ({
    brand_id: form.brand_id,
    model_id: form.model_id || null,
    version: form.version.trim() || null,
    year: toNumOrNull(form.year),
    condition: form.condition,
    mileage_km: form.condition === 'new' ? 0 : toNumOrNull(form.mileage_km),
    fuel: form.fuel || null,
    transmission: form.transmission || null,
    body_type: form.body_type || null,
    power_hp: toNumOrNull(form.power_hp),
    engine: form.engine.trim() || null,
    color_ext: form.color_ext.trim() || null,
    color_int: form.color_int.trim() || null,
    doors: toNumOrNull(form.doors),
    seats: toNumOrNull(form.seats),
    origin: form.origin || null,
    first_hand: form.first_hand,
    wilaya_code: form.wilaya_code || null,
    price_type: form.price_type,
    price_dzd: form.price_type === 'on_request' ? null : toNumOrNull(form.price_dzd),
    ownership_type: form.ownership_type,
    seller_customer_id: form.ownership_type === 'consignment' ? (form.seller_customer_id || null) : null,
    mandate_status: form.ownership_type === 'consignment' ? 'active' : null,
    mandate_expires_at:
      form.ownership_type === 'consignment' && form.mandate_expires_at
        ? `${form.mandate_expires_at}T23:59:59Z`
        : null,
    seller_net_price_dzd: form.ownership_type === 'consignment' ? toNumOrNull(form.seller_net_price_dzd) : null,
    commission_type: form.ownership_type === 'consignment' ? form.commission_type : null,
    commission_value:
      form.ownership_type === 'consignment' && form.commission_value.trim() !== ''
        ? Number(form.commission_value.replace(',', '.'))
        : null,
    marketing_fee_dzd: form.ownership_type === 'consignment' ? (toNumOrNull(form.marketing_fee_dzd) ?? 0) : 0,
    status: statusOverride ?? currentStatus,
    is_featured: form.is_featured,
    description_fr: form.description_fr.trim() || null,
    description_ar: form.description_ar.trim() || null,
    inspection_points: form.inspection_points,
    featureIds: form.featureIds,
  })

  const flushPendingPhotos = async (targetVehicleId: string, baseCount: number, hasCover: boolean) => {
    if (pendingPhotos.length === 0) return []
    const uploaded: VehicleImage[] = []
    for (let i = 0; i < pendingPhotos.length; i++) {
      const p = pendingPhotos[i]
      const img = await uploadVehicleImageFile({
        vehicleId: targetVehicleId,
        blob: p.processed.blob,
        extension: p.processed.extension,
        width: p.processed.width,
        height: p.processed.height,
        isCover: !hasCover && p.is_cover,
        sortOrder: baseCount + i,
        previewDataUrl: import.meta.env.DEV && !isSupabaseConfigured ? p.previewUrl : undefined,
      })
      uploaded.push(img)
      if (p.warnings.length > 0) {
        setSavedWarnings((prev) => ({ ...prev, [img.id]: p.warnings }))
      }
    }
    setPendingPhotos([])
    setSavedImages((prev) => [...prev, ...uploaded])
    return uploaded
  }

  /** Auto-saves the vehicle as draft (or preserves current status) when brand_id is selected. */
  const persistStep = async (statusOverride?: VehicleStatus): Promise<{ id: string; reference: string; slug: string | null } | null> => {
    if (!form.brand_id) return vehicleId && reference ? { id: vehicleId, reference, slug: null } : null
    setSaving(true)
    try {
      const saved = await saveVehicleDraft(vehicleId, buildPayload(statusOverride))
      setVehicleId(saved.id)
      setReference(saved.reference)
      setCurrentStatus(saved.status)
      setLastSavedAt(new Date().toLocaleTimeString(language === 'ar' ? 'ar-DZ' : 'fr-FR', { hour: '2-digit', minute: '2-digit' }))
      if (!routeId) {
        initializedRef.current = saved.id
        navigate(`/admin/vehicules/${saved.id}`, { replace: true })
      }
      if (pendingPhotos.length > 0) {
        await flushPendingPhotos(saved.id, savedImages.length, savedImages.some((i) => i.is_cover))
      }
      void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      void qc.invalidateQueries({ queryKey: ['vehicles'] })
      return { id: saved.id, reference: saved.reference, slug: saved.slug }
    } catch {
      toast.error(t('admin:vehicles.toasts.saveFailed'))
      return null
    } finally {
      setSaving(false)
    }
  }

  const goToStep = async (target: WizardStepNumber) => {
    if (form.brand_id) {
      await persistStep()
    }
    setStep(target)
  }

  const handleSelectFiles = async (files: FileList) => {
    const fileArr = Array.from(files)
    const hasExistingCover = photoItems.some((p) => p.is_cover)

    for (let i = 0; i < fileArr.length; i++) {
      const file = fileArr[i]
      const localId = crypto.randomUUID()
      setUploading((prev) => [...prev, { localId, name: file.name, progress: 25 }])
      try {
        const processed = await processVehicleImage(file)
        setUploading((prev) => prev.map((u) => (u.localId === localId ? { ...u, progress: 65 } : u)))
        const previewUrl = await blobToDataUrl(processed.blob)

        if (vehicleId) {
          const created = await uploadVehicleImageFile({
            vehicleId,
            blob: processed.blob,
            extension: processed.extension,
            width: processed.width,
            height: processed.height,
            isCover: !hasExistingCover && i === 0 && savedImages.length === 0,
            sortOrder: savedImages.length + i,
            previewDataUrl: import.meta.env.DEV && !isSupabaseConfigured ? previewUrl : undefined,
          })
          setSavedImages((prev) => [...prev, created])
          if (processed.warnings.length > 0) {
            setSavedWarnings((prev) => ({ ...prev, [created.id]: processed.warnings }))
          }
        } else {
          setPendingPhotos((prev) => [
            ...prev,
            {
              localId,
              processed,
              previewUrl,
              is_cover: !hasExistingCover && prev.length === 0 && i === 0,
              warnings: processed.warnings,
            },
          ])
        }
        setUploading((prev) => prev.map((u) => (u.localId === localId ? { ...u, progress: 100 } : u)))
      } catch {
        toast.error(t('admin:vehicles.toasts.photoFailed'))
      } finally {
        setUploading((prev) => prev.filter((u) => u.localId !== localId))
      }
    }
  }

  const handleSetCover = async (item: WizardPhotoItem) => {
    if (item.kind === 'pending') {
      setPendingPhotos((prev) => prev.map((p) => ({ ...p, is_cover: p.localId === item.id })))
      return
    }
    if (!vehicleId) return
    await setVehicleCover(vehicleId, item.id)
    setSavedImages((prev) => prev.map((img) => ({ ...img, is_cover: img.id === item.id })))
  }

  const handleReorder = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= photoItems.length) return
    if (!vehicleId) {
      setPendingPhotos((prev) => {
        const copy = [...prev]
        const [moved] = copy.splice(fromIdx, 1)
        copy.splice(toIdx, 0, moved)
        return copy
      })
      return
    }
    const copy = [...savedImages]
    const [moved] = copy.splice(fromIdx, 1)
    copy.splice(toIdx, 0, moved)
    setSavedImages(copy.map((img, i) => ({ ...img, sort_order: i })))
    await reorderVehicleImages(
      vehicleId,
      copy.map((i) => i.id),
    )
  }

  const handleDeletePhoto = async (item: WizardPhotoItem) => {
    if (item.kind === 'pending') {
      setPendingPhotos((prev) => {
        const next = prev.filter((p) => p.localId !== item.id)
        if (item.is_cover && next.length > 0) next[0] = { ...next[0], is_cover: true }
        return next
      })
      return
    }
    await deleteVehicleImage(item.id, item.raw.storage_path)
    setSavedImages((prev) => {
      const next = prev.filter((img) => img.id !== item.id)
      if (item.is_cover && next.length > 0) next[0] = { ...next[0], is_cover: true }
      return next
    })
  }

  const handleAddModel = async () => {
    if (!form.brand_id || !newModelName.trim()) return
    try {
      const created = await addBrandModel(form.brand_id, newModelName, newModelBody || null)
      setExtraModels((prev) => [...prev, created])
      setForm((prev) => ({
        ...prev,
        model_id: created.id,
        body_type: created.body_type ?? prev.body_type,
      }))
      setNewModelName('')
      setNewModelBody('')
      setAddModelOpen(false)
      void qc.invalidateQueries({ queryKey: ['admin', 'vehicle-form-options'] })
      toast.success(t('admin:vehicles.toasts.modelAdded'))
    } catch {
      toast.error(t('admin:vehicles.toasts.actionFailed'))
    }
  }

  const handlePublish = async () => {
    const check = validateVehicleForPublish({
      images: photoItems,
      brand_id: form.brand_id,
      model_id: form.model_id,
      year: toNumOrNull(form.year),
      condition: form.condition,
      mileage_km: form.condition === 'new' ? 0 : toNumOrNull(form.mileage_km),
      fuel: form.fuel,
      transmission: form.transmission,
      price_type: form.price_type,
      price_dzd: toNumOrNull(form.price_dzd),
      ownership_type: form.ownership_type,
      seller_customer_id: form.seller_customer_id || null,
      seller_net_price_dzd: toNumOrNull(form.seller_net_price_dzd),
      commission_type: form.commission_type,
    })

    if (!check.valid) {
      setPublishErrors(check.errors)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setPublishErrors([])
    const targetStatus: VehicleStatus = currentStatus === 'reserved' || currentStatus === 'sold' ? currentStatus : 'available'
    const res = await persistStep(targetStatus)
    if (!res) return

    const shortUrl = `${window.location.origin}/v/${res.reference}`
    const publicPath = res.slug ? `/vehicules/${res.slug}` : `/v/${res.reference}`

    toast.success(t('admin:vehicles.toasts.published'), {
      duration: 8000,
      action: {
        label: t('admin:vehicles.toasts.viewPage'),
        onClick: () => navigate(publicPath),
      },
      cancel: {
        label: t('admin:vehicles.toasts.copyShortLink'),
        onClick: () => {
          void navigator.clipboard?.writeText(shortUrl)
          toast.success(t('admin:vehicles.toasts.copied'))
        },
      },
    })
  }

  const toggleFeature = (fid: string) => {
    setForm((prev) => ({
      ...prev,
      featureIds: prev.featureIds.includes(fid) ? prev.featureIds.filter((x) => x !== fid) : [...prev.featureIds, fid],
    }))
  }

  const togglePresetInspection = (key: string, label: string) => {
    setForm((prev) => {
      const idx = prev.inspection_points.findIndex((p) => p.label_fr === label)
      if (idx >= 0) {
        const next = [...prev.inspection_points]
        next.splice(idx, 1)
        return { ...prev, inspection_points: next }
      }
      return {
        ...prev,
        inspection_points: [...prev.inspection_points, { label_fr: label, label_ar: t(`admin:vehicles.inspectionPresetsAr.${key}`), status: 'ok' }],
      }
    })
  }

  const addCustomInspection = () => {
    const label = customPointLabel.trim()
    if (!label) return
    setForm((prev) => ({
      ...prev,
      inspection_points: [...prev.inspection_points, { label_fr: label, label_ar: label, status: 'ok' }],
    }))
    setCustomPointLabel('')
  }

  if (optionsQuery.isLoading || (routeId && detailQuery.isLoading)) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (optionsQuery.isError || (routeId && detailQuery.isError)) {
    return <ErrorState onRetry={() => void (routeId ? detailQuery.refetch() : optionsQuery.refetch())} />
  }

  const featuresByCategory = FEATURE_CATS.map((cat) => ({
    category: cat,
    items: (optionsQuery.data?.features ?? []).filter((f) => f.category === cat),
  }))

  const parsedPrice = toNumOrNull(form.price_dzd)
  const stepLabels: Record<WizardStepNumber, string> = {
    1: t('admin:vehicles.wizard.steps.photos'),
    2: t('admin:vehicles.wizard.steps.brandModel'),
    3: t('admin:vehicles.wizard.steps.specs'),
    4: t('admin:vehicles.wizard.steps.price'),
    5: t('admin:vehicles.wizard.steps.equipment'),
    6: t('admin:vehicles.wizard.steps.description'),
  }

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-lg">
      {/* Top Bar: Reference + Draft Saved + Preview */}
      <div className="flex flex-wrap items-center justify-between gap-sm rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900">
        <div className="flex items-center gap-sm">
          <Button asChild variant="outline" size="sm" className="h-11">
            <Link to="/admin/vehicules">{t('admin:vehicles.wizard.backList')}</Link>
          </Button>
          {reference && (
            <span className="rounded-sm bg-graphite-100 px-sm py-xs font-label text-label-md text-navy-900 tabular-nums dark:bg-navy-800 dark:text-white">
              <span className="num">{reference}</span>
            </span>
          )}
          {lastSavedAt && (
            <span className="font-label text-label-sm text-success">
              {t('admin:vehicles.wizard.savedAt', { time: lastSavedAt })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-xs">
          {vehicleId && (
            <Button asChild variant="outline" size="sm" className="h-11">
              <Link to={`/admin/vehicules/${vehicleId}/apercu`}>
                <Eye className="size-4" aria-hidden="true" />
                <span>{t('admin:vehicles.actions.preview')}</span>
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11"
            disabled={saving || !form.brand_id}
            onClick={() => void persistStep('draft')}
          >
            <Save className="size-4" aria-hidden="true" />
            <span>{t('admin:vehicles.wizard.saveDraft')}</span>
          </Button>
        </div>
      </div>

      {/* Publication Validation Error Banner (Criterion 5) */}
      {publishErrors.length > 0 && (
        <div role="alert" className="flex flex-col gap-sm rounded border border-danger bg-danger/10 p-base">
          <div className="flex items-center gap-sm font-headline text-headline-sm-mobile text-danger">
            <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
            <span>{t('admin:vehicles.validation.bannerTitle')}</span>
          </div>
          <ul className="flex flex-col gap-xs">
            {publishErrors.map((err) => (
              <li key={err.field}>
                <button
                  type="button"
                  onClick={() => setStep(err.step)}
                  className="inline-flex min-h-11 items-center gap-xs text-start font-label text-label-md text-navy-900 underline decoration-danger underline-offset-4 hover:text-danger dark:text-white"
                >
                  <span>
                    {t('admin:vehicles.validation.stepPrefix', { step: err.step })} — {t(`admin:${err.messageKey}`)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Progress Bar & Steps */}
      <nav aria-label={t('admin:vehicles.wizard.progressLabel')} className="grid grid-cols-3 gap-xs sm:grid-cols-6">
        {([1, 2, 3, 4, 5, 6] as WizardStepNumber[]).map((n) => {
          const active = step === n
          const hasErr = publishErrors.some((e) => e.step === n)
          return (
            <button
              key={n}
              type="button"
              onClick={() => void goToStep(n)}
              className={cn(
                'flex min-h-12 flex-col items-start justify-center rounded-sm border p-sm text-start transition-colors duration-tap',
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : hasErr
                    ? 'border-danger bg-danger/10 text-danger'
                    : 'border-silver-300/60 bg-white text-navy-900 hover:bg-graphite-100 dark:border-navy-800 dark:bg-navy-900 dark:text-white',
              )}
            >
              <span className="font-label text-label-sm opacity-80 tabular-nums">
                <span className="num">{n}/6</span>
              </span>
              <span className="w-full truncate font-label text-label-sm font-semibold">{stepLabels[n]}</span>
            </button>
          )
        })}
      </nav>

      {/* Step Content */}
      <section className="rounded border border-silver-300/40 bg-white p-base dark:border-navy-800 dark:bg-navy-900 lg:p-xl">
        {step === 1 && (
          <WizardMediaStep
            photos={photoItems}
            uploading={uploading}
            videos={videos}
            onSelectFiles={handleSelectFiles}
            onSetCover={handleSetCover}
            onReorder={handleReorder}
            onDeletePhoto={handleDeletePhoto}
            onUploadVideo={async (file) => {
              if (!vehicleId) {
                toast.error(t('admin:vehicles.wizard.saveBrandFirstForVideo'))
                return
              }
              const created = await uploadVehicleVideoFile(vehicleId, file)
              setVideos((prev) => [...prev, created])
            }}
            onAddVideoLink={async (kind, url) => {
              if (!vehicleId) {
                toast.error(t('admin:vehicles.wizard.saveBrandFirstForVideo'))
                return
              }
              const created = await addVehicleVideoLink(vehicleId, kind, url)
              setVideos((prev) => [...prev, created])
            }}
            onDeleteVideo={async (vid) => {
              await deleteVehicleVideo(vid.id, vid.storage_path)
              setVideos((prev) => prev.filter((v) => v.id !== vid.id))
            }}
          />
        )}

        {step === 2 && (
          <div className="flex flex-col gap-base">
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{stepLabels[2]}</h2>

            <div className="flex flex-col gap-xs">
              <label htmlFor="wizard-brand" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.brand')} *
              </label>
              <SearchableSelect
                id="wizard-brand"
                value={form.brand_id}
                placeholder={t('admin:vehicles.wizard.selectBrand')}
                searchPlaceholder={t('admin:vehicles.wizard.searchPlaceholder')}
                emptyLabel={t('admin:vehicles.wizard.noMatch')}
                options={(optionsQuery.data?.brands ?? []).map((b) => ({ value: b.id, label: b.name }))}
                onChange={(brandId) => {
                  setForm((prev) => ({ ...prev, brand_id: brandId, model_id: '' }))
                }}
              />
            </div>

            <div className="flex flex-col gap-xs">
              <div className="flex items-center justify-between gap-sm">
                <label htmlFor="wizard-model" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.model')} *
                </label>
                {canManageModels && form.brand_id && (
                  <Button type="button" size="sm" variant="outline" className="h-9" onClick={() => setAddModelOpen(true)}>
                    <Plus className="size-4" aria-hidden="true" />
                    <span>{t('admin:vehicles.wizard.addModel')}</span>
                  </Button>
                )}
              </div>
              <SearchableSelect
                id="wizard-model"
                value={form.model_id}
                disabled={!form.brand_id}
                placeholder={t('admin:vehicles.wizard.selectModel')}
                searchPlaceholder={t('admin:vehicles.wizard.searchPlaceholder')}
                emptyLabel={t('admin:vehicles.wizard.noMatch')}
                options={brandModels.map((m) => ({ value: m.id, label: m.name }))}
                onChange={(modelId) => {
                  const m = brandModels.find((x) => x.id === modelId)
                  setForm((prev) => ({
                    ...prev,
                    model_id: modelId,
                    body_type: m?.body_type ?? prev.body_type,
                  }))
                }}
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="wizard-version" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.version')}
              </label>
              <input
                id="wizard-version"
                type="text"
                value={form.version}
                onChange={(e) => setForm((prev) => ({ ...prev, version: e.target.value }))}
                placeholder="Allure 1.5 dCi 115ch"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-base">
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{stepLabels[3]}</h2>

            {/* Condition */}
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-navy-900 dark:text-white">{t('admin:vehicles.fields.condition')} *</span>
              <div className="grid grid-cols-2 gap-sm">
                {(['new', 'used'] as VehicleCondition[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        condition: c,
                        mileage_km: c === 'new' ? '0' : prev.mileage_km === '0' ? '' : prev.mileage_km,
                      }))
                    }
                    className={cn(
                      'h-12 rounded-sm border font-label text-label-md transition-colors duration-tap',
                      form.condition === c
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-silver-300 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
                    )}
                  >
                    {t(`common:enums.condition.${c}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-base sm:grid-cols-2">
              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-year" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.year')} *
                </label>
                <input
                  id="wizard-year"
                  type="number"
                  inputMode="numeric"
                  min={1950}
                  max={2100}
                  dir="ltr"
                  value={form.year}
                  onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                  className={inputClass}
                />
              </div>

              {form.condition === 'used' && (
                <div className="flex flex-col gap-xs">
                  <label htmlFor="wizard-mileage" className="font-label text-label-md text-navy-900 dark:text-white">
                    {t('admin:vehicles.fields.mileage')} *
                  </label>
                  <input
                    id="wizard-mileage"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    dir="ltr"
                    value={form.mileage_km}
                    onChange={(e) => setForm((prev) => ({ ...prev, mileage_km: e.target.value }))}
                    placeholder="48000"
                    className={inputClass}
                  />
                </div>
              )}

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-fuel" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.fuel')} *
                </label>
                <select
                  id="wizard-fuel"
                  value={form.fuel}
                  onChange={(e) => setForm((prev) => ({ ...prev, fuel: e.target.value as Fuel | '' }))}
                  className={inputClass}
                >
                  <option value="">{t('admin:vehicles.wizard.choose')}</option>
                  {FUELS.map((f) => (
                    <option key={f} value={f}>
                      {t(`common:enums.fuel.${f}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-transmission" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.transmission')} *
                </label>
                <select
                  id="wizard-transmission"
                  value={form.transmission}
                  onChange={(e) => setForm((prev) => ({ ...prev, transmission: e.target.value as Transmission | '' }))}
                  className={inputClass}
                >
                  <option value="">{t('admin:vehicles.wizard.choose')}</option>
                  {TRANSMISSIONS.map((tr) => (
                    <option key={tr} value={tr}>
                      {t(`common:enums.transmission.${tr}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-body" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.bodyType')}
                </label>
                <select
                  id="wizard-body"
                  value={form.body_type}
                  onChange={(e) => setForm((prev) => ({ ...prev, body_type: e.target.value as BodyType | '' }))}
                  className={inputClass}
                >
                  <option value="">{t('admin:vehicles.wizard.choose')}</option>
                  {BODY_TYPES.map((b) => (
                    <option key={b} value={b}>
                      {t(`common:enums.body.${b}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-power" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.powerHp')}
                </label>
                <input
                  id="wizard-power"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  dir="ltr"
                  value={form.power_hp}
                  onChange={(e) => setForm((prev) => ({ ...prev, power_hp: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-engine" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.engine')}
                </label>
                <input
                  id="wizard-engine"
                  type="text"
                  value={form.engine}
                  onChange={(e) => setForm((prev) => ({ ...prev, engine: e.target.value }))}
                  placeholder="1.5 BlueHDi"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-color-ext" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.colorExt')}
                </label>
                <input
                  id="wizard-color-ext"
                  type="text"
                  value={form.color_ext}
                  onChange={(e) => setForm((prev) => ({ ...prev, color_ext: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-color-int" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.colorInt')}
                </label>
                <input
                  id="wizard-color-int"
                  type="text"
                  value={form.color_int}
                  onChange={(e) => setForm((prev) => ({ ...prev, color_int: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-doors" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.doors')}
                </label>
                <input
                  id="wizard-doors"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={6}
                  dir="ltr"
                  value={form.doors}
                  onChange={(e) => setForm((prev) => ({ ...prev, doors: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-seats" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.seats')}
                </label>
                <input
                  id="wizard-seats"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={9}
                  dir="ltr"
                  value={form.seats}
                  onChange={(e) => setForm((prev) => ({ ...prev, seats: e.target.value }))}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-origin" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.origin')}
                </label>
                <select
                  id="wizard-origin"
                  value={form.origin}
                  onChange={(e) => setForm((prev) => ({ ...prev, origin: e.target.value as VehicleOrigin | '' }))}
                  className={inputClass}
                >
                  <option value="">{t('admin:vehicles.wizard.choose')}</option>
                  {ORIGINS.map((o) => (
                    <option key={o} value={o}>
                      {t(`common:enums.origin.${o}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-wilaya" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.fields.wilaya')}
                </label>
                <select
                  id="wizard-wilaya"
                  value={form.wilaya_code}
                  onChange={(e) => setForm((prev) => ({ ...prev, wilaya_code: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">{t('admin:vehicles.wizard.choose')}</option>
                  {(optionsQuery.data?.wilayas ?? []).map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} — {language === 'ar' ? w.name_ar : w.name_fr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
              <input
                type="checkbox"
                checked={form.first_hand}
                onChange={(e) => setForm((prev) => ({ ...prev, first_hand: e.target.checked }))}
                className="size-5 accent-blue-600"
              />
              <span>{t('admin:vehicles.fields.firstHand')}</span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-base">
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{stepLabels[4]}</h2>

            <WizardConsignmentFields
              values={{
                ownership_type: form.ownership_type,
                seller_customer_id: form.seller_customer_id,
                mandate_expires_at: form.mandate_expires_at,
                seller_net_price_dzd: form.seller_net_price_dzd,
                commission_type: form.commission_type,
                commission_value: form.commission_value,
                marketing_fee_dzd: form.marketing_fee_dzd,
              }}
              publicPriceDzd={parsedPrice}
              lang={language}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
              onApplySuggestedPrice={(suggested) =>
                setForm((prev) => ({
                  ...prev,
                  price_type: prev.price_type === 'on_request' ? 'negotiable' : prev.price_type,
                  price_dzd: String(suggested),
                }))
              }
            />

            <div className="grid grid-cols-1 gap-sm sm:grid-cols-3">
              {(['fixed', 'negotiable', 'on_request'] as PriceType[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, price_type: pt }))}
                  className={cn(
                    'h-12 rounded-sm border px-md font-label text-label-md transition-colors duration-tap',
                    form.price_type === pt
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-silver-300 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
                  )}
                >
                  {pt === 'fixed'
                    ? t('admin:vehicles.wizard.priceFixed')
                    : pt === 'negotiable'
                      ? t('admin:vehicles.wizard.priceNegotiable')
                      : t('admin:vehicles.wizard.priceOnRequest')}
                </button>
              ))}
            </div>

            {form.price_type !== 'on_request' && (
              <div className="flex flex-col gap-xs">
                <label htmlFor="wizard-price" className="font-label text-label-md text-navy-900 dark:text-white">
                  {t('admin:vehicles.wizard.priceDzd')} *
                </label>
                <input
                  id="wizard-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  dir="ltr"
                  value={form.price_dzd}
                  onChange={(e) => setForm((prev) => ({ ...prev, price_dzd: e.target.value }))}
                  placeholder="7850000"
                  className={inputClass}
                />
                {parsedPrice != null && parsedPrice >= 0 && (
                  <div className="mt-xs rounded-sm bg-graphite-100 p-md dark:bg-navy-950">
                    <p className="font-price text-price-md text-navy-900 tabular-nums dark:text-white">
                      <span className="num">{formatNumber(parsedPrice)}</span> {language === 'ar' ? 'دج' : 'DA'}
                    </p>
                    <p className="font-label text-label-md text-blue-600 tabular-nums dark:text-blue-300">
                      <span className="num">{formatNumber(toMillions(parsedPrice))}</span> {millionsLabel[language]}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="flex flex-col gap-lg">
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{stepLabels[5]}</h2>

            <div className="flex flex-col gap-base">
              {featuresByCategory.map(({ category, items }) => (
                <div key={category} className="flex flex-col gap-sm">
                  <h3 className="font-label text-label-md uppercase text-graphite-500 dark:text-silver-300">
                    {t(`admin:vehicles.featureCategories.${category}`)}
                  </h3>
                  <div className="grid grid-cols-1 gap-xs sm:grid-cols-2">
                    {items.map((f: FeatureLite) => {
                      const checked = form.featureIds.includes(f.id)
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleFeature(f.id)}
                          className={cn(
                            'flex min-h-11 items-center gap-sm rounded-sm border px-md py-xs text-start font-body text-body-md transition-colors duration-tap',
                            checked
                              ? 'border-blue-600 bg-blue-600/10 text-navy-900 dark:text-white'
                              : 'border-silver-300/60 bg-white text-graphite-700 dark:border-navy-800 dark:bg-navy-950 dark:text-silver-300',
                          )}
                        >
                          <span
                            className={cn(
                              'flex size-5 shrink-0 items-center justify-center rounded-sm border',
                              checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-silver-300',
                            )}
                          >
                            {checked && <Check className="size-3.5" aria-hidden="true" />}
                          </span>
                          <span>{language === 'ar' ? f.label_ar : f.label_fr}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Inspection points */}
            <div className="flex flex-col gap-sm border-t border-graphite-100 pt-lg dark:border-navy-800">
              <h3 className="font-headline text-headline-sm-mobile text-navy-900 dark:text-white">
                {t('admin:vehicles.wizard.inspectionTitle')}
              </h3>
              <div className="flex flex-wrap gap-xs">
                {PRESET_INSPECTION_KEYS.map((key) => {
                  const frLabel = t(`admin:vehicles.inspectionPresets.${key}`, { lng: 'fr' })
                  const displayLabel = t(`admin:vehicles.inspectionPresets.${key}`)
                  const active = form.inspection_points.some((p) => p.label_fr === frLabel)
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePresetInspection(key, frLabel)}
                      className={cn(
                        'inline-flex h-11 items-center gap-xs rounded-sm border px-md font-label text-label-md',
                        active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-silver-300 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-950 dark:text-white',
                      )}
                    >
                      {active && <Check className="size-4" aria-hidden="true" />}
                      <span>{displayLabel}</span>
                    </button>
                  )
                })}
              </div>

              <div className="flex gap-sm">
                <input
                  type="text"
                  value={customPointLabel}
                  onChange={(e) => setCustomPointLabel(e.target.value)}
                  placeholder={t('admin:vehicles.wizard.customInspectionPlaceholder')}
                  className={inputClass}
                />
                <Button type="button" variant="outline" className="h-12 shrink-0" onClick={addCustomInspection}>
                  <Plus className="size-4" aria-hidden="true" />
                  <span>{t('admin:vehicles.wizard.addPoint')}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="flex flex-col gap-base">
            <h2 className="font-headline text-headline-sm text-navy-900 dark:text-white">{stepLabels[6]}</h2>

            {/* Separate FR & AR textareas — NO "Copy FR to AR" button */}
            <div className="flex flex-col gap-xs">
              <label htmlFor="wizard-desc-fr" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.descriptionFr')}
              </label>
              <textarea
                id="wizard-desc-fr"
                dir="ltr"
                rows={4}
                value={form.description_fr}
                onChange={(e) => setForm((prev) => ({ ...prev, description_fr: e.target.value }))}
                className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="wizard-desc-ar" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.descriptionAr')}
              </label>
              <textarea
                id="wizard-desc-ar"
                dir="rtl"
                rows={4}
                value={form.description_ar}
                onChange={(e) => setForm((prev) => ({ ...prev, description_ar: e.target.value }))}
                className="w-full rounded-sm border border-silver-300 bg-white p-md font-body text-body-md text-navy-900 focus-visible:border-blue-600 focus-visible:outline-none dark:border-navy-800 dark:bg-navy-950 dark:text-white"
              />
            </div>

            <label className="inline-flex min-h-11 items-center gap-sm font-label text-label-md text-navy-900 dark:text-white">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm((prev) => ({ ...prev, is_featured: e.target.checked }))}
                className="size-5 accent-blue-600"
              />
              <span>{t('admin:vehicles.fields.isFeatured')}</span>
            </label>

            <div className="flex flex-col gap-sm border-t border-graphite-100 pt-base sm:flex-row sm:justify-end dark:border-navy-800">
              <Button
                type="button"
                variant="outline"
                className="h-12"
                disabled={saving || !form.brand_id}
                onClick={() => void persistStep('draft')}
              >
                <Save className="size-4" aria-hidden="true" />
                <span>{t('admin:vehicles.wizard.saveDraft')}</span>
              </Button>
              <Button type="button" variant="default" className="h-12" disabled={saving} onClick={() => void handlePublish()}>
                <Send className="size-4" aria-hidden="true" />
                <span>{t('admin:vehicles.wizard.publish')}</span>
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Next / Prev Bar */}
      <div className="flex items-center justify-between gap-sm">
        <Button
          type="button"
          variant="outline"
          className="h-12"
          disabled={step === 1 || saving}
          onClick={() => void goToStep((step - 1) as WizardStepNumber)}
        >
          <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
          <span>{t('admin:vehicles.wizard.prev')}</span>
        </Button>

        {step < 6 ? (
          <Button
            type="button"
            variant="default"
            className="h-12"
            disabled={saving}
            onClick={() => void goToStep((step + 1) as WizardStepNumber)}
          >
            <span>{t('admin:vehicles.wizard.next')}</span>
            <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
          </Button>
        ) : (
          reference && (
            <Button
              type="button"
              variant="outline"
              className="h-12"
              onClick={() => {
                void navigator.clipboard?.writeText(`${window.location.origin}/v/${reference}`)
                toast.success(t('admin:vehicles.toasts.copied'))
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              <span>{t('admin:vehicles.toasts.copyShortLink')}</span>
            </Button>
          )
        )}
      </div>

      {/* Add Model Dialog (owner / admin only) */}
      <Dialog open={addModelOpen} onOpenChange={setAddModelOpen}>
        <DialogContent closeLabel={t('admin:actions.close')}>
          <DialogHeader>
            <DialogTitle>{t('admin:vehicles.wizard.addModel')}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-base">
            <div className="flex flex-col gap-xs">
              <label htmlFor="new-model-name" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.model')}
              </label>
              <input
                id="new-model-name"
                type="text"
                value={newModelName}
                onChange={(e) => setNewModelName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-xs">
              <label htmlFor="new-model-body" className="font-label text-label-md text-navy-900 dark:text-white">
                {t('admin:vehicles.fields.bodyType')}
              </label>
              <select
                id="new-model-body"
                value={newModelBody}
                onChange={(e) => setNewModelBody(e.target.value as BodyType | '')}
                className={inputClass}
              >
                <option value="">{t('admin:vehicles.wizard.choose')}</option>
                {BODY_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {t(`common:enums.body.${b}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAddModelOpen(false)}>
              {t('admin:actions.cancel')}
            </Button>
            <Button type="button" disabled={!newModelName.trim()} onClick={() => void handleAddModel()}>
              {t('admin:actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
