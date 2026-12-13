import { Toaster as Sonner, type ToasterProps } from 'sonner'

/**
 * Toasts (success confirmations). Sits above the 64px mobile bottom bar.
 * Direction follows <html dir>.
 */
function Toaster(props: ToasterProps) {
  const dir = typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
  return (
    <Sonner
      position="bottom-center"
      dir={dir}
      offset={{ bottom: 24 }}
      mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
      toastOptions={{
        classNames: {
          toast:
            '!rounded !border !border-graphite-100 !bg-white !text-navy-900 !shadow-lifted !font-body !text-body-md dark:!border-navy-800 dark:!bg-navy-900 dark:!text-white',
          description: '!text-graphite-500 dark:!text-silver-300',
          actionButton: '!rounded-sm !bg-blue-600 !text-white !font-label',
          success: '[&_[data-icon]]:!text-success',
          error: '[&_[data-icon]]:!text-danger',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
