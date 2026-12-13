import type { StaffRole } from '@/types/database'

export type AdminCapability =
  | 'overview:view'
  | 'vehicles:read'
  | 'vehicles:create'
  | 'vehicles:editFull'
  | 'vehicles:editPriceStatus'
  | 'vehicles:delete'
  | 'leads:read'
  | 'leads:readAll'
  | 'leads:edit'
  | 'content:manage'
  | 'analytics:full'
  | 'analytics:own'
  | 'analytics:content'
  | 'settings:manage'
  | 'users:manage'
  | 'activity:read'

const ROLE_CAPS: Record<StaffRole, ReadonlySet<AdminCapability>> = {
  owner: new Set<AdminCapability>([
    'overview:view',
    'vehicles:read',
    'vehicles:create',
    'vehicles:editFull',
    'vehicles:editPriceStatus',
    'vehicles:delete',
    'leads:read',
    'leads:readAll',
    'leads:edit',
    'content:manage',
    'analytics:full',
    'analytics:own',
    'analytics:content',
    'settings:manage',
    'users:manage',
    'activity:read',
  ]),
  admin: new Set<AdminCapability>([
    'overview:view',
    'vehicles:read',
    'vehicles:create',
    'vehicles:editFull',
    'vehicles:editPriceStatus',
    'vehicles:delete',
    'leads:read',
    'leads:readAll',
    'leads:edit',
    'content:manage',
    'analytics:full',
    'analytics:own',
    'analytics:content',
    'settings:manage',
    'users:manage',
    'activity:read',
  ]),
  sales: new Set<AdminCapability>([
    'overview:view',
    'vehicles:read',
    'vehicles:editPriceStatus',
    'leads:read',
    'leads:edit',
    'analytics:own',
  ]),
  content: new Set<AdminCapability>(['overview:view', 'content:manage', 'analytics:content']),
}

export function can(role: StaffRole | null | undefined, cap: AdminCapability): boolean {
  if (!role) return false
  return ROLE_CAPS[role]?.has(cap) ?? false
}

export function canAccessAdminPath(role: StaffRole | null | undefined, pathname: string): boolean {
  if (!role) return false
  if (pathname === '/admin' || pathname === '/admin/') return can(role, 'overview:view')
  if (pathname.startsWith('/admin/vehicules/nouveau')) return can(role, 'vehicles:create')
  if (/^\/admin\/vehicules\/[^/]+\/apercu/.test(pathname)) return can(role, 'vehicles:read')
  if (/^\/admin\/vehicules\/[^/]+$/.test(pathname)) return can(role, 'vehicles:editFull')
  if (pathname.startsWith('/admin/vehicules')) return can(role, 'vehicles:read')
  if (pathname.startsWith('/admin/demandes')) return can(role, 'leads:read')
  if (pathname.startsWith('/admin/contenu')) return can(role, 'content:manage')
  if (pathname.startsWith('/admin/statistiques')) {
    return can(role, 'analytics:full') || can(role, 'analytics:own') || can(role, 'analytics:content')
  }
  if (pathname.startsWith('/admin/reglages')) return can(role, 'settings:manage')
  return can(role, 'overview:view')
}
