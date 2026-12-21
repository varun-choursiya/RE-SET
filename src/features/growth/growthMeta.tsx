import {
  BookOpen,
  BrainCircuit,
  Briefcase,
  Code2,
  Compass,
  Cpu,
  GraduationCap,
  Languages,
  Palette,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import type { GrowthIconId, GrowthTrack } from '@/types/domain';

export const GROWTH_ICON_OPTIONS: { id: GrowthIconId; label: string }[] = [
  { id: 'book', label: 'Book' },
  { id: 'target', label: 'Target' },
  { id: 'compass', label: 'Compass' },
  { id: 'brain', label: 'Brain' },
  { id: 'code', label: 'Code' },
  { id: 'cpu', label: 'Tech' },
  { id: 'briefcase', label: 'Business' },
  { id: 'graduation', label: 'Study' },
  { id: 'languages', label: 'Language' },
  { id: 'wallet', label: 'Finance' },
  { id: 'palette', label: 'Creative' },
  { id: 'sparkles', label: 'Personal' },
];

export const GROWTH_COLOR_OPTIONS = [
  { id: 'beige', label: 'Warm Beige', hex: '#D6CBB9' },
  { id: 'olive', label: 'Muted Olive', hex: '#99A784' },
  { id: 'slate', label: 'Mineral Slate', hex: '#7D9199' },
  { id: 'dusk', label: 'Quiet Dusk', hex: '#938294' },
  { id: 'clay', label: 'Warm Clay', hex: '#B8866B' },
  { id: 'sand', label: 'Muted Sand', hex: '#C2B094' },
] as const;

export function renderGrowthIcon(
  iconId?: GrowthIconId,
  className: string = 'w-4.5 h-4.5'
) {
  const props = { className, strokeWidth: 1.7 };
  switch (iconId) {
    case 'brain':
      return <BrainCircuit {...props} />;
    case 'code':
      return <Code2 {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'briefcase':
      return <Briefcase {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'languages':
      return <Languages {...props} />;
    case 'wallet':
      return <Wallet {...props} />;
    case 'graduation':
      return <GraduationCap {...props} />;
    case 'palette':
      return <Palette {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'book':
    default:
      return <BookOpen {...props} />;
  }
}

export function inferLegacyIcon(track: GrowthTrack): GrowthIconId {
  if (track.icon) return track.icon;
  switch (track.category) {
    case 'machine-learning':
      return 'brain';
    case 'coding-practice':
      return 'code';
    case 'technical-learning':
      return 'cpu';
    case 'english-communication':
      return 'languages';
    default:
      return 'book';
  }
}

export function inferLegacyColor(track: GrowthTrack): string {
  if (track.color) return track.color;
  switch (track.category) {
    case 'machine-learning':
      return '#99A784';
    case 'python-sql':
      return '#7D9199';
    case 'english-communication':
      return '#938294';
    case 'coding-practice':
      return '#B8866B';
    default:
      return '#D6CBB9';
  }
}
