/**
 * @module react-app/components/settings/GlossarySettings
 *
 * Glossary — named glossary SETS ("AI glossary", "Architecture glossary"…), each an
 * accordion item: header carries the name, entry count and the enable switch;
 * the panel holds the set's identity (rename / site scope / delete) and its
 * entry table. Set order matters (earlier set wins duplicate terms), so new
 * sets and entries append. Resolution semantics live in
 * services/translation/glossary — this surface only edits config.
 */

import { useRef, useState } from 'react';
import {
  Accordion,
  ActionIcon,
  Alert,
  Button,
  Group,
  Menu,
  Paper,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  VisuallyHidden,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { randomId } from '@/core/uid';
import { AlertCircleIcon, CheckCircleIcon, PlusIcon, SearchIcon, TrashIcon } from '@/react-app/components/icons';
import { isSubmitEnter } from '@/react-app/enter-key';
import { reportSave } from '@/react-app/save-failed';
import type { Config, GlossaryEntry, GlossarySet } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import {
  glossaryExportFilename,
  parseGlossaryImport,
  serializeGlossarySet,
  type GlossaryImportError,
} from '@/services/translation/glossary-io';
import ConfirmAction from './ConfirmAction';
import SettingsSection from './SettingsSection';

const importError: Record<GlossaryImportError, () => string> = {
  empty: m.glossary_import_err_empty,
  unrecognized: m.glossary_import_err_unrecognized,
};

// Preset term data translates English into Simplified Chinese, regardless of UI locale.
const GLOSSARY_PRESETS: Array<{ name: () => string; entries: GlossaryEntry[] }> = [
  {
    name: m.glossary_preset_tech,
    entries: [
      { source: 'Token', target: '标记 / 词元', note: 'LLM 计量单位' },
      { source: 'Prompt', target: '提示词', note: '指令' },
      { source: 'Context window', target: '上下文窗口' },
      { source: 'Hallucination', target: '幻觉' },
      { source: 'Embedding', target: '嵌入向量' },
      { source: 'Fine-tuning', target: '微调' },
      { source: 'Zero-shot', target: '零样本' },
      { source: 'Few-shot', target: '少样本' },
      { source: 'Inference', target: '推理' },
      { source: 'Throughput', target: '吞吐量' },
    ],
  },
  {
    name: m.glossary_preset_finance,
    entries: [
      { source: 'Gross margin', target: '毛利率' },
      { source: 'Operating income', target: '营业利润' },
      { source: 'Cash flow', target: '现金流' },
      { source: 'Bull market', target: '牛市' },
      { source: 'Bear market', target: '熊市' },
      { source: 'Due diligence', target: '尽职调查' },
      { source: 'Arbitrage', target: '套利' },
      { source: 'Liquidity', target: '流动性' },
    ],
  },
  {
    name: m.glossary_preset_medical,
    entries: [
      { source: 'Placebo', target: '安慰剂' },
      { source: 'Double-blind', target: '双盲试验' },
      { source: 'Biomarker', target: '生物标志物' },
      { source: 'Efficacy', target: '疗效 / 药效' },
      { source: 'In vitro', target: '体外试验' },
      { source: 'In vivo', target: '体内试验' },
    ],
  },
];

function download(text: string, filename: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export interface GlossarySettingsProps {
  config: Config;
  onSave: (next: Config) => void | Promise<void>;
}

export default function GlossarySettings({ config, onSave }: GlossarySettingsProps) {
  const [newName, setNewName] = useState('');
  const [openSet, setOpenSet] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const save = (glossary: GlossarySet[]) => onSave({ ...config, glossary });

  const importFile = async (file: File) => {
    try {
      const fallbackName = file.name.replace(/\.[^.]+$/, '') || m.glossary_section_title();
      const parsed = parseGlossaryImport(await file.text(), fallbackName);
      const id = randomId();
      await save([
        ...config.glossary,
        {
          id,
          name: parsed.name,
          enabled: true,
          ...(parsed.pattern ? { pattern: parsed.pattern } : {}),
          entries: parsed.entries,
        },
      ]);
      setOpenSet(id);
      setStatus({
        ok: true,
        msg:
          m.glossary_import_done({ name: parsed.name, count: String(parsed.entries.length) }) +
          (parsed.skipped > 0 ? m.glossary_import_skipped({ skipped: String(parsed.skipped) }) : ''),
      });
    } catch (e) {
      const msg = typeof e === 'string' && e in importError ? importError[e as GlossaryImportError]() : String(e);
      setStatus({ ok: false, msg });
    }
  };
  const patchSet = (id: string, patch: Partial<GlossarySet>) =>
    reportSave(save(config.glossary.map((s) => (s.id === id ? { ...s, ...patch } : s))));

  const addSet = () => {
    const name = newName.trim();
    if (!name) return;
    const id = randomId();
    reportSave(save([...config.glossary, { id, name, enabled: true, entries: [] }]));
    setNewName('');
    setOpenSet(id);
  };

  const addPreset = (preset: { name: () => string; entries: GlossaryEntry[] }) => {
    const id = randomId();
    reportSave(save([...config.glossary, { id, name: preset.name(), enabled: true, entries: [...preset.entries] }]));
    setOpenSet(id);
  };

  return (
    <SettingsSection title={m.glossary_section_title()} description={m.glossary_section_desc()}>
      <Group gap="xs" wrap="wrap" align="flex-end">
        <TextInput
          label={m.glossary_set_name_label()}
          placeholder={m.glossary_set_name_ph()}
          value={newName}
          onChange={(e) => setNewName(e.currentTarget.value)}
          onKeyDown={(e) => isSubmitEnter(e) && addSet()}
          style={{ flex: '1 1 200px' }}
        />
        <Button
          variant="light"
          onClick={addSet}
          disabled={!newName.trim()}
          leftSection={<PlusIcon width={12} height={12} />}
        >
          {m.glossary_set_new()}
        </Button>
        <Menu position="bottom-end">
          <Menu.Target>
            <Button
              variant="default"
              styles={{
                root: { height: 'auto', minHeight: 36, maxWidth: '100%', paddingBlock: 8 },
                label: { whiteSpace: 'normal', textAlign: 'start' },
              }}
            >
              {m.glossary_presets()}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {GLOSSARY_PRESETS.map((gp) => (
              <Menu.Item key={gp.name()} onClick={() => addPreset(gp)}>
                {gp.name()} ({gp.entries.length})
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <Button variant="default" onClick={() => fileRef.current?.click()}>
          {m.glossary_import()}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,.csv,.tsv,.txt,application/json,text/csv,text/tab-separated-values,text/plain"
          hidden
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (f) void importFile(f);
            e.currentTarget.value = '';
          }}
        />
      </Group>

      {status && (
        <Alert
          icon={status.ok ? <CheckCircleIcon /> : <AlertCircleIcon />}
          color={status.ok ? 'cinnabar' : 'danger'}
          variant="light"
        >
          {status.msg}
        </Alert>
      )}

      {config.glossary.length === 0 ? (
        <Paper p={{ base: 16, sm: 24 }} radius={12} withBorder>
          <Stack gap="xs" align="center" py="sm">
            <Text size="sm" fw={600}>
              {m.glossary_empty()}
            </Text>
            <Text size="xs" c="dimmed" ta="center">
              {m.glossary_empty_hint()}
            </Text>
            <Group gap="xs" mt={4} maw="100%">
              {GLOSSARY_PRESETS.map((gp) => (
                <Button
                  key={gp.name()}
                  size="xs"
                  variant="light"
                  styles={{
                    root: { height: 'auto', minHeight: 30, maxWidth: '100%', paddingBlock: 6 },
                    label: { whiteSpace: 'normal', textAlign: 'start' },
                  }}
                  onClick={() => addPreset(gp)}
                >
                  + {gp.name()}
                </Button>
              ))}
            </Group>
          </Stack>
        </Paper>
      ) : (
        <Accordion value={openSet} onChange={setOpenSet} radius={12} variant="separated">
          {config.glossary.map((set) => (
            <Accordion.Item
              key={set.id}
              value={set.id}
              style={{ backgroundColor: 'var(--mantine-color-default)', boxShadow: 'none' }}
            >
              <Group wrap="nowrap" gap={0}>
                <Accordion.Control style={{ flex: 1, minWidth: 0 }}>
                  <Group component="span" gap="sm" wrap="nowrap">
                    <Text span size="sm" fw={500} style={{ flex: 1 }}>
                      {set.name}
                    </Text>
                    {set.pattern && (
                      <Text span size="xs" ff="monospace" c="dimmed">
                        {set.pattern}
                      </Text>
                    )}
                    <Text span size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {set.entries.length}
                    </Text>
                  </Group>
                </Accordion.Control>
                <Switch
                  me="md"
                  size="sm"
                  checked={set.enabled}
                  onChange={(e) => patchSet(set.id, { enabled: e.currentTarget.checked })}
                  aria-label={m.glossary_set_enabled_aria({ name: set.name })}
                />
              </Group>
              <Accordion.Panel>
                <SetPanel
                  set={set}
                  onPatch={(patch) => patchSet(set.id, patch)}
                  onDelete={() => save(config.glossary.filter((s) => s.id !== set.id))}
                />
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </SettingsSection>
  );
}

function SetPanel({
  set,
  onPatch,
  onDelete,
}: {
  set: GlossarySet;
  onPatch: (patch: Partial<GlossarySet>) => void;
  onDelete: () => void | Promise<void>;
}) {
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');

  const addEntry = () => {
    const s = source.trim();
    const t = target.trim();
    if (!s || !t) return;
    const entry: GlossaryEntry = { source: s, target: t, ...(note.trim() ? { note: note.trim() } : {}) };
    onPatch({ entries: [...set.entries, entry] });
    setSource('');
    setTarget('');
    setNote('');
  };

  const removeEntry = (index: number) => onPatch({ entries: set.entries.filter((_, i) => i !== index) });

  const filteredEntries = search.trim()
    ? set.entries
        .map((entry, originalIndex) => ({ entry, originalIndex }))
        .filter(
          ({ entry }) =>
            entry.source.toLowerCase().includes(search.toLowerCase()) ||
            entry.target.toLowerCase().includes(search.toLowerCase()) ||
            (entry.note && entry.note.toLowerCase().includes(search.toLowerCase()))
        )
    : set.entries.map((entry, originalIndex) => ({ entry, originalIndex }));

  const emptyMessage = search.trim() && !filteredEntries.length ? m.glossary_search_empty({ query: search }) : '';
  const [announcement] = useDebouncedValue(emptyMessage, 350);

  return (
    <Stack gap="sm">
      <VisuallyHidden role="status">{emptyMessage === announcement ? announcement : ''}</VisuallyHidden>
      <Group gap="xs" align="flex-end" wrap="wrap">
        <TextInput
          label={m.glossary_set_name_label()}
          value={set.name}
          onChange={(e) => onPatch({ name: e.currentTarget.value })}
          style={{ flex: '1 1 140px' }}
        />
        <TextInput
          label={m.glossary_pattern_label()}
          placeholder="*.example.com"
          value={set.pattern ?? ''}
          onChange={(e) => onPatch({ pattern: e.currentTarget.value || undefined })}
          onBlur={(e) => {
            const v = e.currentTarget.value.trim();
            onPatch(v ? { pattern: v } : { pattern: undefined });
          }}
          style={{ flex: '1 1 160px' }}
        />
        <Button variant="subtle" onClick={() => download(serializeGlossarySet(set), glossaryExportFilename(set))}>
          {m.glossary_export()}
        </Button>
        <ConfirmAction
          label={m.glossary_set_delete()}
          message={m.glossary_set_delete_confirm({ name: set.name, count: set.entries.length })}
          onConfirm={onDelete}
        />
      </Group>

      <Group gap="xs" align="flex-end" wrap="wrap">
        <TextInput
          label={m.glossary_source_label()}
          placeholder="Pod"
          value={source}
          onChange={(e) => setSource(e.currentTarget.value)}
          style={{ flex: '1 1 110px' }}
        />
        <TextInput
          label={m.glossary_target_label()}
          placeholder={m.glossary_target_ph()}
          value={target}
          onChange={(e) => setTarget(e.currentTarget.value)}
          onKeyDown={(e) => isSubmitEnter(e) && addEntry()}
          style={{ flex: '1 1 110px' }}
        />
        <TextInput
          label={m.glossary_note_label()}
          value={note}
          onChange={(e) => setNote(e.currentTarget.value)}
          onKeyDown={(e) => isSubmitEnter(e) && addEntry()}
          style={{ flex: '1 1 130px' }}
        />
        <Button
          variant="light"
          onClick={addEntry}
          disabled={!source.trim() || !target.trim()}
          leftSection={<PlusIcon width={12} height={12} />}
        >
          {m.glossary_add()}
        </Button>
      </Group>

      {(set.entries.length > 5 || search.length > 0) && (
        <TextInput
          size="xs"
          type="search"
          label={m.glossary_search_label()}
          placeholder={m.glossary_search()}
          leftSection={<SearchIcon width={12} height={12} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
        />
      )}

      {(set.entries.length > 0 || search.trim()) && (
        <Table.ScrollContainer minWidth={480}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{m.glossary_source_label()}</Table.Th>
                <Table.Th>{m.glossary_target_label()}</Table.Th>
                <Table.Th>{m.glossary_note_label()}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {emptyMessage && (
                <Table.Tr>
                  <Table.Td colSpan={4}>
                    <Text size="sm" c="dimmed" ta="center" py="md">
                      {emptyMessage}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {filteredEntries.map(({ entry: r, originalIndex: i }) => (
                <Table.Tr key={`${r.source}-${i}`}>
                  <Table.Td>
                    <Text size="sm" fw={500}>
                      {r.source}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{r.target}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed">
                      {r.note ?? ''}
                    </Text>
                  </Table.Td>
                  <Table.Td w={40}>
                    <ActionIcon
                      variant="subtle"
                      color="danger"
                      size="md"
                      onClick={() => removeEntry(i)}
                      aria-label={m.glossary_remove_aria({ term: r.source })}
                    >
                      <TrashIcon width={14} height={14} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Stack>
  );
}
