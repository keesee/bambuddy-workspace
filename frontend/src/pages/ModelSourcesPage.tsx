import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Globe, Library, FolderOpen } from 'lucide-react';

import { api } from '../api/client';
import { ManyfoldTab } from '../components/ManyfoldTab';
import { useAuth } from '../contexts/AuthContext';
import { MakerworldPage } from './MakerworldPage';

type SourceTab = 'makerworld' | 'manyfold';

/**
 * Model Sources (#1471): the places models come into the library from, one tab
 * each. MakerWorld takes pasted links; Manyfold is a self-hosted library that
 * is browsed. Each tab shows only to users with that source's permission, and
 * Manyfold only once it is connected, except to those who can connect it.
 */
export function ModelSourcesPage() {
  const { t } = useTranslation();
  const { hasPermission, hasAnyPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewManyfold = hasPermission('manyfold:view');
  const manyfoldStatus = useQuery({
    queryKey: ['manyfold-status'],
    queryFn: () => api.getManyfoldStatus(),
    enabled: canViewManyfold,
  });
  const showManyfold =
    canViewManyfold && (manyfoldStatus.data?.configured === true || hasPermission('settings:update'));

  const tabs: { id: SourceTab; label: string; icon: typeof Globe }[] = [];
  if (hasPermission('makerworld:view')) tabs.push({ id: 'makerworld', label: t('modelSources.tabMakerworld'), icon: Globe });
  if (showManyfold) tabs.push({ id: 'manyfold', label: t('modelSources.tabManyfold'), icon: Library });

  const requested = searchParams.get('tab');
  // A Manyfold-only user, before Manyfold is connected, has no tab; show them
  // the Manyfold tab's "not connected" note rather than an empty page.
  const active =
    tabs.find((tab) => tab.id === requested)?.id ?? tabs[0]?.id ?? (canViewManyfold ? 'manyfold' : undefined);

  return (
    <div className="workspace-page">
      <header className="workspace-command">
        <h1 className="workspace-title"><Globe aria-hidden="true" />{t('modelSources.title')}</h1>
        {hasAnyPermission('library:read', 'library:read_own', 'library:read_all') && (
          <Link to="/files" className="workspace-link-button">
            <FolderOpen aria-hidden="true" />{t('nav.files')}
          </Link>
        )}
      </header>

      <div className="workspace-source">
        {tabs.length > 0 && (
          <nav className="workspace-tabs" aria-label={t('modelSources.title')}>
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={active === id}
                onClick={() => setSearchParams({ tab: id }, { replace: true })}>
                <Icon className="w-4 h-4" aria-hidden="true" />{label}
              </button>
            ))}
          </nav>
        )}
        <div className="workspace-source-content">
          {active === 'makerworld' && <MakerworldPage embedded />}
          {active === 'manyfold' && <ManyfoldTab />}
        </div>
      </div>
    </div>
  );
}
