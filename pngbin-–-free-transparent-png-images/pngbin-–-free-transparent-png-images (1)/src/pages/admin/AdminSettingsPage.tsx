import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useCatalog } from '../../contexts/CatalogContext.tsx';
import { AdPlacementKey, SiteConfig } from '../../types.ts';
import { AdminLayout } from '../../components/AdminLayout.tsx';

export const AdminSettingsPage: React.FC = () => {
  const { isSuperAdmin } = useAuth();
  const {
    siteConfig,
    saveSiteConfig,
    adminsList,
    saveAdminMember,
    deleteAdminMember,
    contactMessages,
    syncStarterCatalogToFirestore,
    seeding,
  } = useCatalog();

  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'editor' | 'super_admin'>('editor');

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  if (!isSuperAdmin) {
    return (
      <AdminLayout title="Settings & Monetization">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          Only Super Admins can modify site settings, AdSense placements, and team permissions.
        </div>
      </AdminLayout>
    );
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    await saveSiteConfig(draft);
    setSaving(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim() || !newName.trim()) return;
    await saveAdminMember({
      uid: newUid.trim(),
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      isActive: true,
    });
    setNewUid('');
    setNewName('');
    setNewEmail('');
  };

  const placementKeys = Object.keys(draft.adPlacements) as AdPlacementKey[];

  return (
    <AdminLayout title="Settings, Ads & Roles">
      <div className="space-y-8">
        <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* General & Analytics */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Upload Limits &amp; Analytics
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure Google Analytics 4, upload thresholds, and contact email.
                </p>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Settings Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GA4 Measurement ID
                </label>
                <input
                  type="text"
                  value={draft.ga4MeasurementId}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, ga4MeasurementId: e.target.value }))
                  }
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Max Upload Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={draft.maxUploadMb}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      maxUploadMb: Math.min(30, Math.max(1, Number(e.target.value) || 25)),
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bulk Upload Batch Limit
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={draft.bulkLimit}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      bulkLimit: Math.min(50, Math.max(1, Number(e.target.value) || 50)),
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Public Contact Email
                </label>
                <input
                  type="email"
                  value={draft.contactEmail}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, contactEmail: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.requireAlpha}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, requireAlpha: e.target.checked }))
                }
              />
              Strictly reject opaque PNG uploads (require alpha transparency channel)
            </label>
          </div>

          {/* Monetization & AdSense Placements */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Monetization &amp; Google AdSense Placements
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Enable or customize ad slots across public pages without interfering with PNG downloads.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {placementKeys.map((key) => {
                const slot = draft.adPlacements[key];
                return (
                  <div
                    key={key}
                    className="border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {slot.label}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={slot.enabled}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              adPlacements: {
                                ...d.adPlacements,
                                [key]: { ...slot, enabled: e.target.checked },
                              },
                            }))
                          }
                        />
                        Enabled
                      </label>
                    </div>
                    <textarea
                      rows={3}
                      value={slot.code}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          adPlacements: {
                            ...d.adPlacements,
                            [key]: { ...slot, code: e.target.value },
                          },
                        }))
                      }
                      placeholder="Paste AdSense or HTML banner snippet..."
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={seeding}
                onClick={() => void syncStarterCatalogToFirestore()}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                {seeding ? 'Syncing Starter Catalog...' : 'Re-sync Starter Categories & PNGs'}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Settings & Ad Slots'}
              </button>
            </div>
          </div>
        </form>

        {/* Role-Based Access Control (Admins & Editors) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Admin &amp; Editor Permissions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Grant Editor permissions (upload/manage PNGs &amp; categories) or Super Admin permissions using a user&rsquo;s Firebase UID.
            </p>
          </div>

          <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="Firebase UID"
              className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Address"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <div className="flex gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'editor' | 'super_admin')}
                className="flex-1 px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="editor">Editor</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {adminsList.map((member) => (
              <div key={member.id} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {member.name} · <span className="text-blue-600">{member.role}</span>
                  </div>
                  <div className="text-slate-500 font-mono">
                    {member.email} · {member.uid}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteAdminMember(member.uid)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  title="Revoke access"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {adminsList.length === 0 && (
              <div className="p-4 text-xs text-slate-500">No team members recorded yet.</div>
            )}
          </div>
        </div>

        {/* Visitor Contact Messages */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            Contact Us Submissions ({contactMessages.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {contactMessages.map((msg) => (
              <div key={msg.id} className="py-3 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{msg.subject}</span>
                  <span className="text-slate-400 font-mono">
                    {msg.createdAt.toLocaleDateString()}
                  </span>
                </div>
                <div className="text-slate-500">
                  From: {msg.name} ({msg.email})
                </div>
                <p className="text-slate-700 pt-1">{msg.message}</p>
              </div>
            ))}
            {contactMessages.length === 0 && (
              <div className="text-xs text-slate-500">No contact inquiries yet.</div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
