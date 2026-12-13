import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BannersTab, FeaturedOrderTab, TestimonialsTab, VideosTab } from '@/components/admin/ContentMediaTabs'
import { HomepageTextsTab, PagesEditorTab } from '@/components/admin/ContentTextsTabs'
import { ErrorState } from '@/components/shared/States'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { fetchBannersAdmin, fetchSocialAdmin, fetchTestimonialsAdmin, updateContentSiteSettings } from '@/lib/adminContent'
import { fetchAdminSiteSettings } from '@/lib/adminSettings'
import { fetchAdminVehicles } from '@/lib/data/adminVehicles'

type ContentTab = 'videos' | 'banners' | 'featured' | 'homepage' | 'testimonials' | 'pages'

export default function AdminContentPage() {
  const { t } = useTranslation('admin')
  const qc = useQueryClient()
  const [tab, setTab] = useState<ContentTab>('videos')

  const socialQ = useQuery({ queryKey: ['admin', 'content', 'social'], queryFn: fetchSocialAdmin })
  const bannersQ = useQuery({ queryKey: ['admin', 'content', 'banners'], queryFn: fetchBannersAdmin })
  const testimonialsQ = useQuery({ queryKey: ['admin', 'content', 'testimonials'], queryFn: fetchTestimonialsAdmin })
  const vehiclesQ = useQuery({ queryKey: ['admin', 'vehicles'], queryFn: fetchAdminVehicles })
  const settingsQ = useQuery({ queryKey: ['admin', 'site-settings'], queryFn: fetchAdminSiteSettings })

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['admin', 'content'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'site-settings'] })
    void qc.invalidateQueries({ queryKey: ['admin', 'vehicles'] })
    void qc.invalidateQueries({ queryKey: ['site-settings'] })
    void qc.invalidateQueries({ queryKey: ['content'] })
    void qc.invalidateQueries({ queryKey: ['vehicles'] })
  }

  if (socialQ.isLoading || bannersQ.isLoading || testimonialsQ.isLoading || vehiclesQ.isLoading || settingsQ.isLoading) {
    return (
      <div className="flex flex-col gap-base" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (socialQ.isError || bannersQ.isError || testimonialsQ.isError || vehiclesQ.isError || settingsQ.isError) {
    return (
      <ErrorState
        onRetry={() =>
          void Promise.all([socialQ.refetch(), bannersQ.refetch(), testimonialsQ.refetch(), vehiclesQ.refetch(), settingsQ.refetch()])
        }
      />
    )
  }

  const homepage = settingsQ.data?.homepage ?? {}
  const pages = settingsQ.data?.pages ?? {}

  return (
    <div className="flex min-w-0 flex-col gap-lg">
      <Tabs value={tab} onValueChange={(v) => setTab(v as ContentTab)} className="min-w-0">
        <TabsList className="flex w-full overflow-x-auto">
          {(['videos', 'banners', 'featured', 'homepage', 'testimonials', 'pages'] as ContentTab[]).map((k) => (
            <TabsTrigger key={k} value={k} className="h-11 shrink-0 px-md">
              {t(`content.tabs.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="videos" className="min-w-0">
          <VideosTab items={socialQ.data ?? []} vehicles={vehiclesQ.data ?? []} onChanged={invalidate} />
        </TabsContent>

        <TabsContent value="banners" className="min-w-0">
          <BannersTab items={bannersQ.data ?? []} onChanged={invalidate} />
        </TabsContent>

        <TabsContent value="featured" className="min-w-0">
          <FeaturedOrderTab
            vehicles={vehiclesQ.data ?? []}
            featuredOrder={homepage.featured_order ?? []}
            onSaveOrder={async (ids) => {
              await updateContentSiteSettings({ homepage: { ...homepage, featured_order: ids } })
            }}
            onChanged={invalidate}
          />
        </TabsContent>

        <TabsContent value="homepage" className="min-w-0">
          <HomepageTextsTab key={settingsQ.data?.updated_at ?? 'hp'} homepage={homepage} onSaved={invalidate} />
        </TabsContent>

        <TabsContent value="testimonials" className="min-w-0">
          <TestimonialsTab items={testimonialsQ.data ?? []} vehicles={vehiclesQ.data ?? []} onChanged={invalidate} />
        </TabsContent>

        <TabsContent value="pages" className="min-w-0">
          <PagesEditorTab key={settingsQ.data?.updated_at ?? 'pg'} pages={pages} onSaved={invalidate} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
