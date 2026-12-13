import { lazy, Suspense, type ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'

import { AdminLayout } from '@/components/layout/AdminLayout'
import { PublicLayout, type PublicRouteHandle } from '@/components/layout/PublicLayout'

// Route-based code splitting (this module only builds the route table; not a fast-refresh boundary)
/* oxlint-disable react/only-export-components */
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'))
const ShortLinkPage = lazy(() => import('@/pages/public/ShortLinkPage'))
const CataloguePage = lazy(() => import('@/pages/public/CataloguePage'))
const BrandCataloguePage = lazy(() => import('@/pages/public/BrandCataloguePage'))
const FavoritesPage = lazy(() => import('@/pages/public/FavoritesPage'))
const VehiclePage = lazy(() => import('@/pages/public/VehiclePage'))
const PlaceholderPage = lazy(() => import('@/pages/public/PlaceholderPage'))
const AdminPlaceholderPage = lazy(() => import('@/pages/admin/AdminPlaceholderPage'))
const UiGalleryPage = import.meta.env.DEV ? lazy(() => import('@/pages/dev/UiGalleryPage')) : null

function page<P extends object>(Component: ComponentType<P>, props?: P) {
  return (
    <Suspense fallback={<div className="min-h-[60dvh]" aria-busy="true" />}>
      <Component {...(props as P)} />
    </Suspense>
  )
}

const placeholder = (titleKey: string, phase: number) => page(PlaceholderPage, { titleKey, phase })

/** Public routes — mounted twice: at / (French) and at /ar (Arabic, RTL). */
function publicRoutes(): RouteObject[] {
  const routes: RouteObject[] = [
    { index: true, element: page(HomePage) },
    { path: 'vehicules', element: page(CataloguePage, { variant: 'all' }) },
    { path: 'neufs', element: page(CataloguePage, { variant: 'new' }) },
    { path: 'occasions', element: page(CataloguePage, { variant: 'used' }) },
    { path: 'marques', element: placeholder('nav.brands', 3) },
    { path: 'marques/:brand', element: page(BrandCataloguePage) },
    {
      path: 'vehicules/:slug',
      element: page(VehiclePage),
      // The StickyContactBar replaces the global bottom bar on vehicle pages (mobile)
      handle: { hideBottomBar: true } satisfies PublicRouteHandle,
    },
    { path: 'v/:reference', element: page(ShortLinkPage) },
    { path: 'favoris', element: page(FavoritesPage) },
    { path: 'a-propos', element: placeholder('nav.about', 3) },
    { path: 'contact', element: placeholder('nav.contact', 3) },
    { path: 'faq', element: placeholder('nav.faq', 3) },
    { path: 'mentions-legales', element: placeholder('nav.legal', 3) },
    { path: 'confidentialite', element: placeholder('nav.privacy', 3) },
  ]
  if (UiGalleryPage) routes.push({ path: 'dev/ui', element: page(UiGalleryPage) })
  routes.push({ path: '*', element: page(NotFoundPage) })
  return routes
}

const adminPlaceholder = (titleKey: string, phase: number) => page(AdminPlaceholderPage, { titleKey, phase })

export const router = createBrowserRouter([
  {
    path: '/admin/login',
    element: adminPlaceholder('login.title', 5),
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      { index: true, element: adminPlaceholder('nav.home', 5) },
      { path: 'vehicules', element: adminPlaceholder('nav.vehicles', 6) },
      { path: 'vehicules/nouveau', element: adminPlaceholder('nav.addVehicle', 6) },
      { path: 'demandes', element: adminPlaceholder('nav.leads', 7) },
      { path: 'contenu', element: adminPlaceholder('nav.content', 8) },
      { path: 'statistiques', element: adminPlaceholder('nav.analytics', 8) },
      { path: 'reglages', element: adminPlaceholder('nav.settings', 8) },
      { path: '*', element: adminPlaceholder('nav.home', 5) },
    ],
  },
  { path: '/ar', element: <PublicLayout />, children: publicRoutes() },
  { path: '/', element: <PublicLayout />, children: publicRoutes() },
])
