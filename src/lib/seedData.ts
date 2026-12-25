import { collection, doc, getDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const SAMPLE_APP_IDS = [
  'vlc-media-player',
  '7-zip',
  'signal-messenger',
  'godot-engine',
  'obs-studio',
  'adobe-lightroom',
] as const;

const DEFAULT_CATEGORIES = [
  {
    id: 'cat_communication',
    name: 'Communication',
    slug: 'communication',
    description: 'Private messaging, voice calls, and team collaboration apps.',
    icon: 'MessageSquare',
    platform: 'android' as const,
  },
  {
    id: 'cat_social_media',
    name: 'Social Media',
    slug: 'social-media',
    description: 'Community networks, creator apps, and social platforms.',
    icon: 'Globe',
    platform: 'android' as const,
  },
  {
    id: 'cat_media_players',
    name: 'Media Players',
    slug: 'media-players',
    description: 'Audio, video playback, and streaming utilities for desktop and mobile.',
    icon: 'PlayCircle',
    platform: 'all' as const,
  },
  {
    id: 'cat_photo_video',
    name: 'Photo & Video',
    slug: 'photo-video',
    description: 'Image editing, RAW workflows, screen recording, and creative studios.',
    icon: 'Camera',
    platform: 'all' as const,
  },
  {
    id: 'cat_productivity',
    name: 'Productivity',
    slug: 'productivity',
    description: 'Office suites, note-taking apps, and workflow organizers.',
    icon: 'FolderKanban',
    platform: 'all' as const,
  },
  {
    id: 'cat_education',
    name: 'Education',
    slug: 'education',
    description: 'Learning tools, reference guides, and study applications.',
    icon: 'GraduationCap',
    platform: 'all' as const,
  },
  {
    id: 'cat_security',
    name: 'Security & Privacy',
    slug: 'security',
    description: 'Password managers, encryption tools, and security utilities.',
    icon: 'Shield',
    platform: 'all' as const,
  },
  {
    id: 'cat_browsers',
    name: 'Browsers',
    slug: 'browsers',
    description: 'Fast, privacy-focused web browsers for mobile and desktop.',
    icon: 'Globe',
    platform: 'all' as const,
  },
  {
    id: 'cat_utilities',
    name: 'Windows Utilities',
    slug: 'windows-utilities',
    description: 'File archivers, system tools, and productivity helpers for Windows.',
    icon: 'Wrench',
    platform: 'windows' as const,
  },
  {
    id: 'cat_tools',
    name: 'Android Tools',
    slug: 'android-tools',
    description: 'Everyday mobile utilities, file managers, and system helpers.',
    icon: 'Smartphone',
    platform: 'android' as const,
  },
  {
    id: 'cat_dev_tools',
    name: 'Development Tools',
    slug: 'development-tools',
    description: 'Game engines, editors, SDKs, and open-source developer software.',
    icon: 'Code2',
    platform: 'all' as const,
  },
  {
    id: 'cat_games',
    name: 'Games',
    slug: 'games',
    description: 'Open-world, strategy, indie, and mobile games from verified publishers.',
    icon: 'Gamepad2',
    platform: 'games' as const,
  },
];

export async function seedDefaultCategories(): Promise<{ added: number; firstId: string }> {
  try {
    const batch = writeBatch(db);
    let added = 0;

    for (const cat of DEFAULT_CATEGORIES) {
      const catRef = doc(db, 'categories', cat.id);
      const snap = await getDoc(catRef);
      if (!snap.exists()) {
        batch.set(catRef, {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          icon: cat.icon,
          platform: cat.platform,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        added += 1;
      }
    }

    if (added > 0) {
      await batch.commit();
    }
    return { added, firstId: DEFAULT_CATEGORIES[0].id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'default_categories');
  }
}

export async function removeSampleApps(): Promise<number> {
  try {
    const batch = writeBatch(db);
    let ops = 0;
    let removedApps = 0;

    for (const appId of SAMPLE_APP_IDS) {
      const appRef = doc(db, 'apps', appId);
      const appSnap = await getDoc(appRef);
      if (!appSnap.exists()) continue;

      for (const sub of ['download_links', 'versions', 'screenshots'] as const) {
        const subSnap = await getDocs(collection(db, 'apps', appId, sub));
        for (const d of subSnap.docs) {
          batch.delete(d.ref);
          ops += 1;
        }
      }

      batch.delete(appRef);
      ops += 1;
      removedApps += 1;
    }

    if (ops > 0) {
      await batch.commit();
    }
    return removedApps;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'sample_apps');
  }
}
