import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'

import { PublicLayout, type PublicRouteHandle } from '@/components/layout/PublicLayout'

// Route-based code splitting (this module only builds the route table; not a fast-refresh boundary)
/* oxlint-disable react/only-export-components */
const AdminAuthShell = lazy(() => import('@/components/layout/AdminRouteShell').then((m) => ({ default: m.AdminAuthShell })))
const AdminLoginShell = lazy(() => import('@/components/layout/AdminRouteShell').then((m) => ({ default: m.AdminLoginShell })))
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'))
const ShortLinkPage = lazy(() => import('@/pages/public/ShortLinkPage'))
const CataloguePage = lazy(() => import('@/pages/public/CataloguePage'))
const BrandCataloguePage = lazy(() => import('@/pages/public/BrandCataloguePage'))
const FavoritesPage = lazy(() => import('@/pages/public/FavoritesPage'))
const VehiclePage = lazy(() => import('@/pages/public/VehiclePage'))
const BrandsPage = lazy(() => import('@/pages/public/BrandsPage'))
const AboutPage = lazy(() => import('@/pages/public/AboutPage'))
const SellVehiclePage = lazy(() => import('@/pages/public/SellVehiclePage'))
const ContactPage = lazy(() => import('@/pages/public/ContactPage'))
const FaqPage = lazy(() => import('@/pages/public/FaqPage'))
const LegalPage = lazy(() => import('@/pages/public/LegalPage'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminOverviewPage = lazy(() => import('@/pages/admin/AdminOverviewPage'))
const AdminVehiclesPage = lazy(() => import('@/pages/admin/AdminVehiclesPage'))
const AdminVehicleWizardPage = lazy(() => import('@/pages/admin/AdminVehicleWizardPage'))
const AdminVehiclePreviewPage = lazy(() => import('@/pages/admin/AdminVehiclePreviewPage'))
const AdminLeadsPage = lazy(() => import('@/pages/admin/AdminLeadsPage'))
const AdminLeadDetailPage = lazy(() => import('@/pages/admin/AdminLeadDetailPage'))
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'))
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/AdminAnalyticsPage'))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'))
const UiGalleryPage = import.meta.env.DEV ? lazy(() => import('@/pages/dev/UiGalleryPage')) : null

function page<P extends object>(Component: ComponentType<P>, props?: P) {
  return (
    <Suspense fallback={<div className="min-h-[60dvh]" aria-busy="true" />}>
      <Component {...(props as P)} />
    </Suspense>
  )
}


/** Public routes — mounted twice: at / (French) and at /ar (Arabic, RTL). */
function publicRoutes(): RouteObject[] {
  const routes: RouteObject[] = [
    { index: true, element: page(HomePage) },
    { path: 'vehicules', element: page(CataloguePage, { variant: 'all' }) },
    { path: 'neufs', element: page(CataloguePage, { variant: 'new' }) },
    { path: 'occasions', element: page(CataloguePage, { variant: 'used' }) },
    { path: 'marques', element: page(BrandsPage) },
    { path: 'marques/:brand', element: page(BrandCataloguePage) },
    {
      path: 'vehicules/:slug',
      element: page(VehiclePage),
      // The StickyContactBar replaces the global bottom bar on vehicle pages (mobile)
      handle: { hideBottomBar: true } satisfies PublicRouteHandle,
    },
    { path: 'v/:reference', element: page(ShortLinkPage) },
    { path: 'favoris', element: page(FavoritesPage) },
    { path: 'vendre', element: page(SellVehiclePage) },
    { path: 'a-propos', element: page(AboutPage) },
    { path: 'contact', element: page(ContactPage) },
    { path: 'faq', element: page(FaqPage) },
    { path: 'mentions-legales', element: page(LegalPage, { variant: 'legal' }) },
    { path: 'confidentialite', element: page(LegalPage, { variant: 'privacy' }) },
  ]
  if (UiGalleryPage) routes.push({ path: 'dev/ui', element: page(UiGalleryPage) })
  routes.push({ path: '*', element: page(NotFoundPage) })
  return routes
}

export const router = createBrowserRouter([
  {
    path: '/admin/login',
    element: (
      <Suspense fallback={<div className="min-h-dvh bg-graphite-100 dark:bg-navy-950" aria-busy="true" />}>
        <AdminLoginShell>{page(AdminLoginPage)}</AdminLoginShell>
      </Suspense>
    ),
  },
  {
    path: '/admin',
    element: (
      <Suspense fallback={<div className="min-h-dvh bg-graphite-100 dark:bg-navy-950" aria-busy="true" />}>
        <AdminAuthShell />
      </Suspense>
    ),
    children: [
      { index: true, element: page(AdminOverviewPage) },
      { path: 'vehicules', element: page(AdminVehiclesPage) },
      { path: 'vehicules/nouveau', element: page(AdminVehicleWizardPage) },
      { path: 'vehicules/:id/apercu', element: page(AdminVehiclePreviewPage) },
      { path: 'vehicules/:id', element: page(AdminVehicleWizardPage) },
      { path: 'demandes', element: page(AdminLeadsPage) },
      { path: 'demandes/:id', element: page(AdminLeadDetailPage) },
      { path: 'contenu', element: page(AdminContentPage) },
      { path: 'statistiques', element: page(AdminAnalyticsPage) },
      { path: 'reglages', element: page(AdminSettingsPage) },
      { path: '*', element: page(AdminOverviewPage) },
    ],
  },
  { path: '/ar', element: <PublicLayout />, children: publicRoutes() },
  { path: '/', element: <PublicLayout />, children: publicRoutes() },
])
