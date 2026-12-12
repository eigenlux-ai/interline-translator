/** Settings workspace. Brand tokens and shared controls remain owned by VisualManager. */

import { useEffect, useRef, useState } from 'react';
import { Center, Group, Loader, Text, UnstyledButton } from '@mantine/core';
import {
  ArchiveIcon,
  BookIcon,
  BrushIcon,
  CaptionsIcon,
  DatabaseIcon,
  EngineIcon,
  GearIcon,
  GlobeIcon,
  InfoCircleIcon,
} from '@/react-app/components/icons';
import AboutSettings from '@/react-app/components/settings/AboutSettings';
import BackupSettings from '@/react-app/components/settings/BackupSettings';
import CacheSettings from '@/react-app/components/settings/CacheSettings';
import GeneralSettings from '@/react-app/components/settings/GeneralSettings';
import GlossarySettings from '@/react-app/components/settings/GlossarySettings';
import PromptStyleSettings from '@/react-app/components/settings/PromptStyleSettings';
import ProviderSettings from '@/react-app/components/settings/ProviderSettings';
import SiteSettings from '@/react-app/components/settings/SiteSettings';
import VideoSubtitleSettings from '@/react-app/components/settings/VideoSubtitleSettings';
import { useConfig } from '@/react-app/hooks/useConfig';
import { syncUiLocaleFrom } from '@/i18n';
import { m } from '@/paraglide/messages.js';
import cls from './Options.module.css';

type SectionId =
  | 'video-subtitles'
  | 'general'
  | 'styles'
  | 'glossary'
  | 'providers'
  | 'sites'
  | 'cache'
  | 'backup'
  | 'about';

// label/hint are message FUNCTIONS (called in render, so they follow the
// interface language) — a plain string here would freeze the compile-time locale.
const NAV: Array<{ id: SectionId; label: () => string; hint: () => string; Icon: typeof GearIcon }> = [
  { id: 'general', label: m.options_nav_general, hint: m.options_nav_general_hint, Icon: GearIcon },
  { id: 'video-subtitles', label: m.video_subtitles_title, hint: m.video_subtitles_hint, Icon: CaptionsIcon },
  { id: 'styles', label: m.options_nav_styles, hint: m.options_nav_styles_hint, Icon: BrushIcon },
  { id: 'glossary', label: m.options_nav_glossary, hint: m.options_nav_glossary_hint, Icon: BookIcon },
  { id: 'providers', label: m.options_nav_providers, hint: m.options_nav_providers_hint, Icon: EngineIcon },
  { id: 'sites', label: m.options_nav_sites, hint: m.options_nav_sites_hint, Icon: GlobeIcon },
  { id: 'cache', label: m.options_nav_cache, hint: m.options_nav_cache_hint, Icon: DatabaseIcon },
  { id: 'backup', label: m.options_nav_backup, hint: m.options_nav_backup_hint, Icon: ArchiveIcon },
  { id: 'about', label: m.options_nav_about, hint: m.options_nav_about_hint, Icon: InfoCircleIcon },
];

export default function OptionsApp() {
  const { config, save, patch } = useConfig();
  const [active, setActive] = useState<SectionId>(() =>
    window.location.hash === '#video-subtitles' ? 'video-subtitles' : 'general'
  );
  const navRef = useRef<HTMLElement>(null);
  const [hasMoreNavigation, setHasMoreNavigation] = useState(false);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const updateOverflow = () => {
      setHasMoreNavigation(nav.scrollWidth - nav.clientWidth - Math.abs(nav.scrollLeft) > 1);
    };
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(nav);
    nav.addEventListener('scroll', updateOverflow, { passive: true });
    return () => {
      observer.disconnect();
      nav.removeEventListener('scroll', updateOverflow);
    };
  }, [config]);

  if (!config) {
    return (
      <Center h="100vh">
        <Loader color="cinnabar" />
      </Center>
    );
  }

  // Push the resolved UI locale into the Paraglide runtime before any child
  // evaluates an m.*() — a config edit re-renders this root, re-syncing live.
  syncUiLocaleFrom(config);

  return (
    <div className={cls.page}>
      <div className={cls.shell}>
        <header className={cls.masthead}>
          <div className={cls.wordmark}>
            <span className={cls.gloss}>行间</span>
            <span className={cls.brand}>Interline</span>
          </div>
          <Text className={cls.tagline} c="dimmed" size="sm">
            {m.options_tagline()}
          </Text>
        </header>

        <div className={cls.body}>
          <div className={cls.navFrame} data-more={hasMoreNavigation || undefined}>
            <nav ref={navRef} className={cls.nav} aria-label={m.options_nav_aria()}>
              {NAV.map(({ id, label, hint, Icon }) => {
                let count: number | null = null;
                if (id === 'providers') {
                  count = config.providers.filter((p) => p.enabled && !p.draft).length;
                } else if (id === 'glossary') {
                  count = config.glossary.length;
                } else if (id === 'sites') {
                  count = config.siteControl.rules.length;
                } else if (id === 'styles') {
                  count = config.prompt.styles.length;
                }

                return (
                  <UnstyledButton
                    key={id}
                    type="button"
                    className={`${cls.navItem} ${active === id ? cls.navItemActive : ''}`}
                    aria-current={active === id ? 'page' : undefined}
                    onClick={() => setActive(id)}
                  >
                    <Icon width={16} height={16} />
                    <Group justify="space-between" align="center" flex={1} wrap="nowrap" gap="xs">
                      <span className={cls.navLabel}>
                        {label()}
                        <span className={cls.navHint}>{hint()}</span>
                      </span>
                      {count !== null && count > 0 && <span className={cls.navCount}>{count}</span>}
                    </Group>
                  </UnstyledButton>
                );
              })}
            </nav>
          </div>
          <main className={cls.content}>
            {active === 'video-subtitles' && (
              <VideoSubtitleSettings config={config} onOpenCache={() => setActive('cache')} />
            )}
            {active === 'general' && <GeneralSettings config={config} onPatch={patch} />}
            {active === 'styles' && <PromptStyleSettings config={config} onSave={save} />}
            {active === 'glossary' && <GlossarySettings config={config} onSave={save} />}
            {active === 'providers' && <ProviderSettings config={config} onSave={save} />}
            {active === 'sites' && <SiteSettings config={config} onSave={save} />}
            {active === 'cache' && <CacheSettings config={config} onPatch={patch} />}
            {active === 'about' && <AboutSettings />}
            {active === 'backup' && (
              <BackupSettings config={config} onSave={save} onOpenProviders={() => setActive('providers')} />
            )}
          </main>
        </div>

        <footer className={cls.footer}>
          <Text size="xs" c="dimmed">
            Interline · 行间
          </Text>
          {['general', 'video-subtitles', 'glossary', 'sites'].includes(active) && (
            <Text size="xs" c="dimmed">
              {m.options_footer_autosave()}
            </Text>
          )}
        </footer>
      </div>
    </div>
  );
}
