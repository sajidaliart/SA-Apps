import React from 'react';
import {
  Camera,
  Code2,
  FolderKanban,
  Gamepad2,
  Globe,
  GraduationCap,
  Lock,
  MessageSquare,
  Music,
  Palette,
  PlayCircle,
  Shield,
  Smartphone,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  PlayCircle,
  Wrench,
  MessageSquare,
  Camera,
  Code2,
  Gamepad2,
  Shield,
  Globe,
  GraduationCap,
  Lock,
  Music,
  Palette,
  Smartphone,
  FolderKanban,
};

export type CategoryIconName = keyof typeof ICON_MAP;

export const CATEGORY_ICON_OPTIONS: CategoryIconName[] = Object.keys(ICON_MAP) as CategoryIconName[];

export function CategoryIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as CategoryIconName] || FolderKanban;
  return <Icon className={className} />;
}
