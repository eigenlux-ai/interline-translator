import { SimpleGrid, Text, UnstyledButton } from '@mantine/core';
import { CheckIcon } from './icons.jsx';
import { fontLabels } from './labels.js';
import './Appearance.css';

const previews = {
  zh: {
    aria: '译文字体：',
    gloss: '在此预览译文样式',
    sample: '落霞与孤鹜齐飞，秋水共长天一色。',
    face: { fontFamily: '"LXGW WenKai", "Kaiti SC", "STKaiti", "KaiTi", "AR PL UKai CN", serif' },
  },
  en: {
    aria: 'Translation typeface: ',
    gloss: 'Preview of translation appearance',
    sample: 'The quick brown fox jumps over the lazy dog.',
    face: { fontFamily: '"Palatino", "Palatino Linotype", "Georgia", serif', fontStyle: 'italic' },
  },
};

/** @param {{ locale?: 'zh' | 'en', value?: 'kai' | 'inherit' }} props */
export function TypefacePicker({ locale = 'zh', value = 'kai' }) {
  const preview = previews[locale];
  return (
    <SimpleGrid cols={2} spacing={12} className="elyx-typefaces" lang={locale}>
      {['kai', 'inherit'].map((option, index) => {
        const active = option === value;
        const label = fontLabels[locale][index];
        const face = option === 'kai' ? preview.face : { fontFamily: 'inherit' };

        return (
          <UnstyledButton
            key={option}
            className="elyx-typeface"
            aria-label={preview.aria + label}
            aria-pressed={active}
          >
            <span className="elyx-typeface-heading">
              <Text
                component="span"
                style={{
                  fontSize: 14,
                  fontWeight: active ? 600 : 500,
                  color: active ? 'var(--interline-accent-ink)' : 'var(--mantine-color-text)',
                  lineHeight: 1.25,
                }}
              >
                {label}
              </Text>
              {active && (
                <span className="elyx-typeface-tick" aria-hidden="true">
                  <CheckIcon width={12} height={12} strokeWidth={2.5} />
                </span>
              )}
            </span>
            <Text component="span" style={{ ...face, fontSize: 16, lineHeight: 1.4, color: 'var(--interline-gloss)' }}>
              {preview.gloss}
            </Text>
            <Text
              component="span"
              style={{ ...face, fontSize: 12, lineHeight: 1.4, color: 'var(--mantine-color-placeholder)' }}
            >
              {preview.sample}
            </Text>
          </UnstyledButton>
        );
      })}
    </SimpleGrid>
  );
}
