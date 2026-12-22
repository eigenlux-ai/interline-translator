/**
 * @module react-app/components/settings/SiteSettings
 *
 * Default translation behaviour + per-site rules (glob patterns). `always` =
 * auto-translate on load; `auto` = manual trigger; `never` = blocked.
 */

import { SegmentedControl, Stack, Text } from '@mantine/core';
import { reportSave } from '@/react-app/save-failed';
import type { Config, SiteMode, SiteRule } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import PatternRuleTable from './PatternRuleTable';
import SettingsSection from './SettingsSection';

/** Built per render — the labels follow the interface language. */
const modeOptions = (): Array<{ value: SiteMode; label: string }> => [
  { value: 'auto', label: m.site_mode_manual() },
  { value: 'always', label: m.site_mode_always() },
  { value: 'never', label: m.site_mode_never() },
];

export interface SiteSettingsProps {
  config: Config;
  onSave: (next: Config) => void | Promise<void>;
}

export default function SiteSettings({ config, onSave }: SiteSettingsProps) {
  const sc = config.siteControl;

  const save = (siteControl: Config['siteControl']) => reportSave(onSave({ ...config, siteControl }));
  const setDefault = (mode: SiteMode) => save({ ...sc, defaultMode: mode });
  const setRules = (rules: SiteRule[]) => save({ ...sc, rules });

  return (
    <SettingsSection title={m.site_section_title()} description={m.site_section_desc()}>
      <Stack gap={8}>
        <Text size="sm" fw={500}>
          {m.site_default_label()}
        </Text>
        <SegmentedControl
          aria-label={m.site_default_label()}
          data={modeOptions()}
          value={sc.defaultMode}
          onChange={(v) => setDefault(v as SiteMode)}
        />
      </Stack>

      <Stack gap={8}>
        <Text size="sm" fw={500}>
          {m.site_rules_label()}
        </Text>
        <PatternRuleTable
          rules={sc.rules}
          onChange={setRules}
          makeRule={(pattern) => ({ pattern, mode: 'always' as SiteMode })}
          addLabel={m.site_add_rule()}
          removeAria={m.site_remove_rule_aria}
          renderControl={(r, replace) => (
            <SegmentedControl
              aria-label={m.site_rule_mode({ pattern: r.pattern })}
              size="xs"
              data={modeOptions()}
              value={r.mode}
              onChange={(v) => replace({ ...r, mode: v as SiteMode })}
            />
          )}
        />
      </Stack>
    </SettingsSection>
  );
}
