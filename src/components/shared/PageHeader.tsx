import { cn } from '@/lib/utils'

/** Light page title band (eyebrow + H1), Stitch catalogue style. */
export function PageHeader({
  eyebrow,
  title,
  children,
  className,
}: {
  eyebrow?: string
  title: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('border-b border-graphite-100 bg-white', className)}>
      <div className="container-page flex flex-col gap-sm py-xl lg:py-2xl">
        {eyebrow && <p className="font-label text-label-sm text-blue-600 uppercase">{eyebrow}</p>}
        <h1 className="font-headline text-headline-lg-mobile text-navy-900 lg:text-headline-lg">{title}</h1>
        {children}
      </div>
    </section>
  )
}
