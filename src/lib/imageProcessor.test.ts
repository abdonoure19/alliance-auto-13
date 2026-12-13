import { describe, expect, it } from 'vitest'

import { computeMeanLuminance, computeTargetDimensions, detectImageWarnings, MAX_IMAGE_EDGE } from './imageProcessor.ts'

describe('imageProcessor', () => {
  it('downscales images exceeding 2400px on the longest edge and never upscales smaller ones', () => {
    expect(computeTargetDimensions(4000, 3000)).toEqual({ width: MAX_IMAGE_EDGE, height: 1800 })
    expect(computeTargetDimensions(3000, 4000)).toEqual({ width: 1800, height: MAX_IMAGE_EDGE })
    expect(computeTargetDimensions(2400, 1600)).toEqual({ width: 2400, height: 1600 })
    expect(computeTargetDimensions(800, 600)).toEqual({ width: 800, height: 600 })
  })

  it('flags low_resolution (< 1200px width) and too_dark warnings without blocking', () => {
    expect(detectImageWarnings({ width: 1199, height: 800, meanLuminance: 120 })).toEqual(['low_resolution'])
    expect(detectImageWarnings({ width: 1200, height: 800, meanLuminance: 120 })).toEqual([])
    expect(detectImageWarnings({ width: 1600, height: 1200, meanLuminance: 20 })).toEqual(['too_dark'])
    expect(detectImageWarnings({ width: 900, height: 600, meanLuminance: 15 })).toEqual(['low_resolution', 'too_dark'])
  })

  it('computes Rec.709 mean luminance from RGBA buffers', () => {
    const black = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255])
    const white = new Uint8ClampedArray([255, 255, 255, 255])
    expect(computeMeanLuminance(black)).toBe(0)
    expect(Math.round(computeMeanLuminance(white))).toBe(255)
  })
})
