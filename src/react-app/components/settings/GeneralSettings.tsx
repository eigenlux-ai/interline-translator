/**
 * @module react-app/components/settings/GeneralSettings
 *
 * Language pair, default provider, and appearance.
 */

import { useEffect, useState } from 'react';
import { Button, Group, MultiSelect, Paper, SegmentedControl, Select, Stack, Switch, Text, Title } from '@mantine/core';
import { AlertCircleIcon, CheckCircleIcon } from '@/react-app/components/icons';
import { useVisual } from '@/react-app/managers/VisualManager/context';
import type { VisualColorScheme } from '@/react-app/managers/VisualManager/defs';
import { reportSave } from '@/react-app/save-failed';
import { sourceOptions, type Config, type DisplayMode } from '@/data/models';
import { UI_LANG_NAMES, UI_LANGS, type UiLangSetting } from '@/data/models/lang';
import { m } from '@/paraglide/messages.js';
import { translationLanguageOptions } from '@/services/config/language-defaults';
import { detectorStatus, downloadDetectorModel, type DetectorStatus } from '@/services/detect/model';
import cls from './GeneralSettings.module.css';
import SettingsSection from './SettingsSection';
import StylePreview, { FontPreview } from './StylePreview';

const DETECTOR_COPY: Record<DetectorStatus | 'checking', () => string> = {
  available: m.settings_detector_ready,
  downloading: m.settings_detector_downloading,
  unavailable: m.settings_detector_unavailable,
  checking: m.settings_detector_checking,
  downloadable: m.settings_detector_downloadable,
};

export interface GeneralSettingsProps {
  config: Config;
  onPatch: (partial: Partial<Config>) => void | Promise<void>;
}

export default function GeneralSettings({ config, onPatch }: GeneralSettingsProps) {
  const { colorScheme, setColorScheme } = useVisual();
  const [detector, setDetector] = useState<DetectorStatus | 'checking'>('checking');
  useEffect(() => {
    void detectorStatus().then(setDetector);
  }, []);
  const downloadModel = async () => {
    setDetector('downloading');
    try {
      await downloadDetectorModel(); // this click is the required user gesture
      setDetector('available');
    } catch {
      setDetector(await detectorStatus());
    }
  };

  const DetectorIcon = detector === 'available' ? CheckCircleIcon : AlertCircleIcon;
  const sources = sourceOptions(m.settings_source_auto());

  // Usable engines, plus the current default when it is not: an unusable
  // default must still show what the user picked (and why it fails) instead
  // of a blank field.
  const providerOptions = config.providers
    .filter((p) => (p.enabled && !p.draft) || p.id === config.translate.defaultProviderId)
    .map((p) => {
      const label = p.label ?? p.id;
      if (p.enabled && !p.draft) return { value: p.id, label };
      const state = p.draft && !p.validationError ? m.provider_badge_draft() : m.provider_state_unavailable();
      return { value: p.id, label: `${label} (${state})` };
    });

  const patch = (partial: Partial<Config>) => reportSave(onPatch(partial));
  const setTranslate = (partial: Partial<Config['translate']>) =>
    patch({ translate: { ...config.translate, ...partial } });
  const setAppearance = (partial: Partial<Config['appearance']>) =>
    patch({ appearance: { ...config.appearance, ...partial } });
  const setInput = (partial: Partial<Config['inputTranslation']>) =>
    patch({ inputTranslation: { ...config.inputTranslation, ...partial } });
  const input = config.inputTranslation;
  const targets = translationLanguageOptions(config.translate.target, input.target, ...config.translate.skipLanguages);

  return (
    <SettingsSection title={m.settings_general_title()} description={m.settings_general_desc()}>
      <div className={cls.layout}>
        <div className={cls.column}>
          {/* Card 1: Translation and target language */}
          <Paper className={cls.section} radius={0}>
            <Stack gap="md">
              <Title order={3}>{m.settings_translation_title()}</Title>

              <Group grow preventGrowOverflow={false} wrap="wrap">
                <Select
                  label={m.settings_source_label()}
                  data={sources}
                  value={config.translate.source}
                  onChange={(v) => v && setTranslate({ source: v })}
                  allowDeselect={false}
                />
                <Select
                  label={m.settings_target_label()}
                  data={targets}
                  value={config.translate.target}
                  onChange={(v) => v && setTranslate({ target: v })}
                  allowDeselect={false}
                />
              </Group>

              <Select
                label={m.settings_ui_language()}
                description={m.settings_ui_language_desc()}
                data={[
                  { value: 'auto', label: m.settings_ui_language_auto() },
                  ...UI_LANGS.map((l) => ({ value: l, label: UI_LANG_NAMES[l] })),
                ]}
                value={config.language.ui}
                onChange={(v) => v && patch({ language: { ui: v as UiLangSetting } })}
                allowDeselect={false}
              />

              <Select
                label={m.settings_default_provider()}
                description={m.settings_default_provider_desc()}
                data={providerOptions}
                value={config.translate.defaultProviderId ?? null}
                onChange={(v) => v && setTranslate({ defaultProviderId: v })}
                allowDeselect={false}
              />

              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div>
                  <Text component="label" htmlFor="page-context" size="sm" fw={500}>
                    {m.settings_page_context_label()}
                  </Text>
                  <Text id="page-context-description" size="xs" c="dimmed" maw={460}>
                    {m.settings_page_context_desc()}
                  </Text>
                </div>
                <Switch
                  checked={config.translate.pageContext ?? false}
                  onChange={(e) => setTranslate({ pageContext: e.currentTarget.checked })}
                  id="page-context"
                  aria-describedby="page-context-description"
                />
              </Group>

              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div>
                  <Text component="label" htmlFor="rich-text" size="sm" fw={500}>
                    {m.settings_rich_text_label()}
                  </Text>
                  <Text id="rich-text-description" size="xs" c="dimmed" maw={460}>
                    {m.settings_rich_text_desc()}
                  </Text>
                </div>
                <Switch
                  checked={config.translate.richText ?? true}
                  onChange={(e) => setTranslate({ richText: e.currentTarget.checked })}
                  id="rich-text"
                  aria-describedby="rich-text-description"
                />
              </Group>

              <MultiSelect
                label={m.settings_skip_langs()}
                description={m.settings_skip_langs_desc()}
                placeholder={config.translate.skipLanguages.length ? undefined : m.settings_skip_langs_none()}
                data={targets}
                value={config.translate.skipLanguages}
                onChange={(v) => setTranslate({ skipLanguages: v })}
                clearable
                searchable
              />
            </Stack>
          </Paper>

          {/* Card 3: In-place input translation */}
          <Paper className={cls.section} radius={0}>
            <Stack gap="sm">
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div>
                  <Title order={3}>
                    <label htmlFor="input-translation">{m.settings_input_title()}</label>
                  </Title>
                  <Text id="input-translation-description" size="xs" c="dimmed">
                    {m.settings_input_desc({ count: input.triggerCount })}
                    {m.settings_input_hint_1()}
                    <Text span ff="monospace">
                      /en
                    </Text>
                    {m.settings_input_hint_2()}
                    <Text span ff="monospace">
                      en:
                    </Text>
                    {m.settings_input_hint_3()}
                  </Text>
                </div>
                <Switch
                  checked={input.enabled}
                  onChange={(e) => setInput({ enabled: e.currentTarget.checked })}
                  id="input-translation"
                  aria-describedby="input-translation-description"
                />
              </Group>
              {input.enabled && (
                <Group gap="md" align="flex-end" pt={4}>
                  <Select
                    label={m.settings_input_target()}
                    description={m.settings_input_target_desc()}
                    data={targets}
                    value={input.target}
                    onChange={(v) => v && setInput({ target: v })}
                    allowDeselect={false}
                    w={160}
                  />
                  <Stack gap={8}>
                    <Text size="sm" fw={500}>
                      {m.settings_input_trigger()}
                    </Text>
                    <SegmentedControl
                      aria-label={m.settings_input_trigger()}
                      size="xs"
                      data={['2', '3', '4', '5']}
                      value={String(input.triggerCount)}
                      onChange={(v) => setInput({ triggerCount: Number(v) })}
                    />
                  </Stack>
                </Group>
              )}
            </Stack>
          </Paper>

          {/* Card 4: On-device language detection */}
          <Paper className={`${cls.section} ${cls.detector}`} radius={0}>
            <Group justify="space-between" align="center" wrap="nowrap">
              <Stack gap={2}>
                <Title order={3}>{m.settings_detector_prefix().replace(/[:：\s]+$/, '')}</Title>
                <Group gap={8} wrap="nowrap" align="flex-start" role="status">
                  <DetectorIcon
                    width={14}
                    height={14}
                    aria-hidden="true"
                    style={{
                      flexShrink: 0,
                      color:
                        detector === 'available'
                          ? 'var(--mantine-color-teal-light-color)'
                          : 'var(--mantine-color-dimmed)',
                    }}
                  />
                  <Text size="xs" c="dimmed" lh={1.5}>
                    {DETECTOR_COPY[detector]()}
                  </Text>
                </Group>
              </Stack>
              {(detector === 'downloadable' || detector === 'downloading') && (
                <Button
                  size="compact-sm"
                  variant="subtle"
                  loading={detector === 'downloading'}
                  aria-busy={detector === 'downloading'}
                  onClick={downloadModel}
                >
                  {m.settings_detector_download()}
                </Button>
              )}
            </Group>
          </Paper>
        </div>
        <div className={cls.column}>
          {/* Card 2: Typography and display preview */}
          <Paper className={cls.section} radius={0}>
            <Stack gap="md">
              <Stack gap={8} className={cls.preview}>
                <div>
                  <Text size="sm" fw={500}>
                    {m.settings_style_title()}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {m.settings_style_desc()}
                  </Text>
                </div>
                <StylePreview
                  value={config.appearance.bilingualStyle}
                  onChange={(v) => setAppearance({ bilingualStyle: v })}
                  font={config.appearance.translationFont}
                />
              </Stack>

              <Stack gap={8}>
                <Text size="sm" fw={500}>
                  {m.settings_font_title()}
                </Text>
                <FontPreview
                  value={config.appearance.translationFont}
                  onChange={(v) => setAppearance({ translationFont: v })}
                />
              </Stack>

              <Stack gap={8}>
                <Text size="sm" fw={500}>
                  {m.display_label()}
                </Text>
                <SegmentedControl
                  aria-label={m.display_label()}
                  data={[
                    { value: 'bilingual', label: m.display_bilingual() },
                    { value: 'translation', label: m.display_translation() },
                    { value: 'original', label: m.display_original() },
                  ]}
                  value={config.appearance.displayMode ?? 'bilingual'}
                  onChange={(v) => setAppearance({ displayMode: v as DisplayMode })}
                />
              </Stack>

              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div>
                  <Text component="label" htmlFor="interleave" size="sm" fw={500}>
                    {m.interleave_label()}
                  </Text>
                  <Text id="interleave-description" size="xs" c="dimmed">
                    {m.interleave_desc()}
                  </Text>
                </div>
                <Switch
                  id="interleave"
                  aria-describedby="interleave-description"
                  checked={config.appearance.paragraphInterleave ?? true}
                  onChange={(e) => setAppearance({ paragraphInterleave: e.currentTarget.checked })}
                />
              </Group>

              <Stack gap={8}>
                <Text size="sm" fw={500}>
                  {m.settings_appearance_title()}
                </Text>
                <SegmentedControl
                  aria-label={m.settings_appearance_title()}
                  data={[
                    { value: 'light', label: m.settings_appearance_light() },
                    { value: 'dark', label: m.settings_appearance_dark() },
                    { value: 'auto', label: m.settings_appearance_auto() },
                  ]}
                  value={colorScheme}
                  onChange={(v) => reportSave(setColorScheme(v as VisualColorScheme))}
                />
              </Stack>
            </Stack>
          </Paper>
        </div>
      </div>
    </SettingsSection>
  );
}
