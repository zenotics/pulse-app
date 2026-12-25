import {
  Activity,
  BedDouble,
  Bike,
  BookOpen,
  Brain,
  Camera,
  Code,
  Coffee,
  Droplets,
  Dumbbell,
  Footprints,
  Heart,
  Languages,
  Leaf,
  Moon,
  Music,
  Pencil,
  Sparkles,
  Sun,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const ICONS = {
  activity: Activity,
  dumbbell: Dumbbell,
  book: BookOpen,
  sparkles: Sparkles,
  water: Droplets,
  focus: Brain,
  sleep: Moon,
  coffee: Coffee,
  journal: Pencil,
  heart: Heart,
  outdoors: Leaf,
  music: Music,
  bike: Bike,
  food: Utensils,
  morning: Sun,
  rest: BedDouble,
  language: Languages,
  code: Code,
  photo: Camera,
  walk: Footprints,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export const ICON_CHOICES: { id: IconName; label: string }[] = [
  { id: "activity", label: "Pulse" },
  { id: "dumbbell", label: "Workout" },
  { id: "book", label: "Reading" },
  { id: "sparkles", label: "Cleaning" },
  { id: "water", label: "Water" },
  { id: "focus", label: "Focus" },
  { id: "sleep", label: "Sleep" },
  { id: "coffee", label: "Morning" },
  { id: "journal", label: "Journal" },
  { id: "heart", label: "Health" },
  { id: "outdoors", label: "Outdoors" },
  { id: "music", label: "Music" },
  { id: "bike", label: "Bike" },
  { id: "food", label: "Food" },
  { id: "morning", label: "Sun" },
  { id: "rest", label: "Rest" },
  { id: "language", label: "Language" },
  { id: "code", label: "Code" },
  { id: "photo", label: "Photo" },
  { id: "walk", label: "Walk" },
];

export function HabitGlyph({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name as IconName] ?? Activity;
  return <Icon className={className} strokeWidth={2.25} aria-hidden="true" />;
}
