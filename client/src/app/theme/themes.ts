import type { ThemeName } from '@/lib/db/types'

export interface ThemeDef {
  value: ThemeName
  label: string
  mode: 'dark' | 'light'
  description: string
  /** A few of that theme's own real token colors, for rendering a mini swatch
   *  preview — kept in sync by hand with index.css's [data-theme="..."] blocks. */
  swatch: { bg: string; card: string; primary: string; secondary: string; success: string }
}

export const THEMES: ThemeDef[] = [
  {
    value: 'midnight-garden',
    label: 'Midnight Garden',
    mode: 'dark',
    description: 'The original — calm lavender and pink over deep purple-black.',
    swatch: { bg: '#100f1c', card: '#211e33', primary: '#b9a0f5', secondary: '#f2cb75', success: '#91ceaa' },
  },
  {
    value: 'obsidian-gold',
    label: 'Obsidian Gold',
    mode: 'dark',
    description: 'Sleek black and warm gold. Premium, focused.',
    swatch: { bg: '#0b0b0d', card: '#1b1a1d', primary: '#e8c468', secondary: '#f2cb75', success: '#8fc9a3' },
  },
  {
    value: 'forest-green',
    label: 'Forest Green',
    mode: 'dark',
    description: 'Deep green, nature-grounded and quiet.',
    swatch: { bg: '#0e1712', card: '#1a2b22', primary: '#8fd0a6', secondary: '#e3c878', success: '#91ceaa' },
  },
  {
    value: 'ocean-calm',
    label: 'Ocean Calm',
    mode: 'dark',
    description: 'Cool teal and cyan over deep navy. Steady, focused.',
    swatch: { bg: '#0a141f', card: '#16263a', primary: '#6dd3e3', secondary: '#f0c675', success: '#7fd9ae' },
  },
  {
    value: 'sunset-energy',
    label: 'Sunset Energy',
    mode: 'dark',
    description: 'Warm coral and orange. Bold and motivating.',
    swatch: { bg: '#1a100a', card: '#2e1d10', primary: '#ff9466', secondary: '#ffd166', success: '#8fcb8f' },
  },
  {
    value: 'mono-elegant',
    label: 'Mono Elegant',
    mode: 'dark',
    description: 'Near-grayscale with a single gold accent. Minimal and refined.',
    swatch: { bg: '#0c0c0e', card: '#1b1b1e', primary: '#e3e3e8', secondary: '#d4af6a', success: '#7fbf8f' },
  },
  {
    value: 'warm-light',
    label: 'Warm Light',
    mode: 'light',
    description: 'Cream and soft purple. Bright, classic.',
    swatch: { bg: '#faf6ef', card: '#ffffff', primary: '#8a66d6', secondary: '#c98a1f', success: '#3f9566' },
  },
  {
    value: 'soft-pastel',
    label: 'Soft Pastel',
    mode: 'light',
    description: 'Gentle multi-hue pastels. Airy and friendly.',
    swatch: { bg: '#fdf9fc', card: '#ffffff', primary: '#b08ce0', secondary: '#f0ae76', success: '#6fc090' },
  },
  {
    value: 'lavender-dream',
    label: 'Lavender Dream',
    mode: 'light',
    description: 'Soft purple on near-white. Dreamy and imaginative.',
    swatch: { bg: '#faf8ff', card: '#ffffff', primary: '#8a6fd6', secondary: '#e8a94f', success: '#4f9e72' },
  },
  {
    value: 'rose-quartz',
    label: 'Rose Quartz',
    mode: 'light',
    description: 'Warm rose and pink. Soft and romantic.',
    swatch: { bg: '#fff8f8', card: '#ffffff', primary: '#d6698c', secondary: '#d9a05c', success: '#4a9873' },
  },
]

export const THEME_MAP = new Map(THEMES.map((t) => [t.value, t]))

export function isLightTheme(theme: ThemeName | undefined): boolean {
  return theme ? THEME_MAP.get(theme)?.mode === 'light' : false
}
