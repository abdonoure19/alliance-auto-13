import * as React from 'react'
import { Drawer as DrawerPrimitive } from 'vaul'

import { cn } from '@/lib/utils'

/**
 * Bottom sheet with drag handle (vaul). Used on mobile for filters and forms.
 * 12px top radius, lifted shadow, iPhone safe-area padding.
 */
function Drawer(props: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}
function DrawerTrigger(props: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}
function DrawerPortal(props: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}
function DrawerClose(props: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-navy-950/60 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  )
}

function DrawerContent({
  className,
  children,
  handleLabel,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content> & { handleLabel?: string }) {
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 mt-2xl flex max-h-[92dvh] flex-col rounded-t-md bg-background pb-safe text-foreground shadow-lifted outline-none',
          className,
        )}
        {...props}
      >
        <div
          aria-hidden={handleLabel ? undefined : true}
          aria-label={handleLabel}
          className="mx-auto mt-sm mb-xs h-1.5 w-12 shrink-0 rounded-full bg-silver-300"
        />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="drawer-header" className={cn('flex flex-col gap-xs px-5 pt-xs pb-base text-start', className)} {...props} />
}
function DrawerBody({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="drawer-body" className={cn('min-h-0 flex-1 overflow-y-auto px-5', className)} {...props} />
}
function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn('mt-auto flex flex-col gap-sm border-t border-graphite-100 px-5 py-base dark:border-navy-800', className)}
      {...props}
    />
  )
}
function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn('font-headline text-headline-sm-mobile text-navy-900 dark:text-white', className)}
      {...props}
    />
  )
}
function DrawerDescription({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description data-slot="drawer-description" className={cn('text-body-md text-muted-foreground', className)} {...props} />
  )
}

export {
  Drawer as BottomSheet,
  DrawerBody as BottomSheetBody,
  DrawerClose as BottomSheetClose,
  DrawerContent as BottomSheetContent,
  DrawerDescription as BottomSheetDescription,
  DrawerFooter as BottomSheetFooter,
  DrawerHeader as BottomSheetHeader,
  DrawerTitle as BottomSheetTitle,
  DrawerTrigger as BottomSheetTrigger,
}
