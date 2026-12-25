import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { fetchUserFavorites } from '../lib/firestoreApi';
import { getAppPath, getPlatformLabel } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { AppIcon } from '../components/AppIcon';
import { SeoHead } from '../components/SeoHead';
import { Button, EmptyState, Input, Label } from '../components/ui/primitives';

export function FavoritesPage() {
  const { user, authReady } = useAuth();
  const queryClient = useQueryClient();

  const { data: favorites = [], isLoading } = useQuery({
    queryKey: ['favorites', user?.uid],
    queryFn: () => fetchUserFavorites(user!.uid),
    enabled: Boolean(authReady && user?.uid),
  });

  const removeMutation = useMutation({
    mutationFn: async (favId: string) => {
      await deleteDoc(doc(db, 'favorites', favId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites', user?.uid] });
      toast.success('Removed from favorites.');
    },
  });

  if (!authReady) return null;
  if (!user) return <Navigate to="/login" state={{ from: '/favorites' }} replace />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Saved Favorites | AppVault"
        description="View your saved apps and software on AppVault."
        canonicalPath="/favorites"
        noindex
      />
      <h1 className="font-display text-3xl font-bold text-[#0F172A]">Your Favorites</h1>
      <p className="mt-1 text-sm text-slate-500">Quick access to apps and software you bookmarked.</p>

      <div className="mt-8">
        {isLoading ? (
          <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
        ) : favorites.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <Link
                  to={getAppPath({ slug: fav.appSlug, appType: fav.appType })}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <AppIcon src={fav.iconUrl} alt={fav.appName} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#0F172A] hover:text-[#0284C7]">
                      {fav.appName}
                    </p>
                    <p className="text-xs text-slate-500">{getPlatformLabel(fav.platform)}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => removeMutation.mutate(fav.id)}
                  aria-label={`Remove ${fav.appName} from favorites`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Heart className="h-9 w-9" />}
            title="No saved favorites yet"
            description="Click the Favorite button on any app or software page to keep it handy here."
            action={
              <Link to="/search">
                <Button>Explore Catalog</Button>
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, profile, authReady, isAdmin, updateDisplayName, signOut } = useAuth();
  const [name, setName] = useState(profile?.displayName || '');
  const [saving, setSaving] = useState(false);

  if (!authReady) return null;
  if (!user) return <Navigate to="/login" state={{ from: '/profile' }} replace />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = name.trim() || profile?.displayName || '';
    if (!target) {
      toast.error('Please enter a display name.');
      return;
    }
    setSaving(true);
    try {
      await updateDisplayName(target);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Account Profile | AppVault"
        description="Manage your AppVault display name and account preferences."
        canonicalPath="/profile"
        noindex
      />
      <h1 className="font-display text-3xl font-bold text-[#0F172A]">Account Profile</h1>
      <p className="mt-1 text-sm text-slate-500">Manage your AppVault member details.</p>

      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || 'Profile avatar'}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0F172A] font-display text-xl font-semibold text-white">
              {(profile?.displayName || 'U').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-display text-lg font-semibold text-[#0F172A]">
              {profile?.displayName || 'AppVault Member'}
            </p>
            <p className="text-sm text-slate-500">{user.email}</p>
            <p className="mt-1 text-xs font-medium text-[#059669]">
              {isAdmin ? 'Administrator Account' : 'Member Account'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="profile-display-name">Display Name</Label>
            <Input
              id="profile-display-name"
              defaultValue={profile?.displayName || ''}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link to="/admin">
                  <Button variant="outline">
                    <ShieldCheck className="h-4 w-4 text-[#059669]" />
                    Admin Dashboard
                  </Button>
                </Link>
              )}
              <Button variant="ghost" onClick={() => void signOut()}>
                Sign Out
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
