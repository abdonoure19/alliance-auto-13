import { AdminLayout } from '@/components/layout/AdminLayout'
import { AdminAuthProvider } from '@/contexts/AdminAuthContext'

export function AdminAuthShell() {
  return (
    <AdminAuthProvider>
      <AdminLayout />
    </AdminAuthProvider>
  )
}

export function AdminLoginShell({ children }: { children: React.ReactNode }) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>
}
