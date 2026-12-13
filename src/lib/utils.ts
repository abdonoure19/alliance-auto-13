import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * tailwind-merge must know the Stitch type scale, otherwise `text-label-md`
 * is mistaken for a text colour and silently removes `text-white` (and vice versa).
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['xs', 'sm', 'md', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'],
      radius: ['sm', 'md', 'lg', 'xl', 'full'],
    },
    classGroups: {
      'font-size': [
        {
          text: [
            'display-lg',
            'display-lg-mobile',
            'headline-lg',
            'headline-lg-mobile',
            'headline-md',
            'headline-sm',
            'headline-sm-mobile',
            'price-lg',
            'price-md',
            'body-lg',
            'body-md',
            'label-md',
            'label-sm',
            'arabic-display',
            'arabic-heading',
            'arabic-body',
          ],
        },
      ],
      shadow: [{ shadow: ['soft', 'lifted', 'bar'] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
