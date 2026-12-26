import {
  Sparkles, Target, BookOpen, Dumbbell, Music, Wallet, Briefcase,
  GraduationCap, Heart, Plane, Home, Palette, Code, Calculator,
  Utensils, Baby, PawPrint, Guitar, Brain, Stethoscope, Scale,
  ShoppingBag, Users, Camera, Leaf, Trophy, Clock, NotebookPen,
  Dumbbell as Fitness, Languages, Gamepad2, Shirt, Flower2,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** A small, explicit allowlist of icons a generated or user-picked module can
 *  use — never `import * as Icons from 'lucide-react'` here (see project
 *  memory: that dynamic-lookup pattern pulled the entire icon library into a
 *  single 886KB chunk once already). Add new entries deliberately. */
export const MODULE_ICON_MAP: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  target: Target,
  book: BookOpen,
  dumbbell: Dumbbell,
  music: Music,
  wallet: Wallet,
  briefcase: Briefcase,
  graduation: GraduationCap,
  heart: Heart,
  plane: Plane,
  home: Home,
  palette: Palette,
  code: Code,
  calculator: Calculator,
  food: Utensils,
  baby: Baby,
  pet: PawPrint,
  guitar: Guitar,
  brain: Brain,
  medical: Stethoscope,
  legal: Scale,
  shopping: ShoppingBag,
  people: Users,
  camera: Camera,
  leaf: Leaf,
  trophy: Trophy,
  clock: Clock,
  notes: NotebookPen,
  fitness: Fitness,
  language: Languages,
  game: Gamepad2,
  clothing: Shirt,
  flower: Flower2,
}

export const MODULE_ICON_NAMES = Object.keys(MODULE_ICON_MAP)

export function resolveModuleIcon(name: string): LucideIcon {
  return MODULE_ICON_MAP[name] ?? Sparkles
}

export const MODULE_COLOR_PALETTE = [
  '#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED',
  '#F5A0A0', '#A0F5D8', '#F5E0A0', '#C9A0F5', '#A0D8F5',
]
