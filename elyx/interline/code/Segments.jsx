import { SegmentedControl } from '@mantine/core';
import { fontLabels } from './labels.js';

/** @typedef {'trigger' | 'display' | 'subtitles' | 'appearance' | 'sites' | 'font' | 'duration' | 'expiry'} Group */

// Canvas props are scalars. Keep labels and option order local to each instance.
const cacheDays = [7, 15, 30, 90];
const labels = {
  zh: {
    appearance: ['浅色', '深色', '跟随系统'],
    display: ['双语对照', '仅译文', '仅原文'],
    sites: ['手动', '自动翻译', '不翻译'],
    font: fontLabels.zh,
    duration: [...cacheDays.map((days) => days + ' 天'), '自定义'],
    expiry: ['使用时续期', '固定期限'],
  },
  en: {
    appearance: ['Light', 'Dark', 'Follow system'],
    display: ['Bilingual', 'Translation only', 'Original only'],
    sites: ['Manual', 'Always', 'Never'],
    font: fontLabels.en,
    duration: [...cacheDays.map((days) => days + ' days'), 'Custom'],
    expiry: ['Renew on use', 'Fixed lifetime'],
  },
};

function options(group, locale) {
  if (group === 'trigger') return ['2', '3', '4', '5'];
  if (group === 'subtitles') return [...labels[locale].display].reverse();
  return labels[locale][group];
}

// The floating panel centers its xs labels in 32px rows.
const fontStyles = {
  label: { minHeight: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' },
};

/** @param {{ group?: Group, locale?: 'zh'|'en', selected?: number, disabled?: boolean, size?: 'xs'|'sm' }} props */
export function Segments({ group = 'display', locale = 'zh', selected = 0, disabled = false, size = 'sm' }) {
  const data = options(group, locale);
  // The compact site rule uses Mantine's intrinsic option widths and xs padding.
  const siteRule = group === 'sites' && size === 'xs';
  const styles = siteRule ? { label: { paddingInline: 6 } } : group === 'font' ? fontStyles : undefined;
  return (
    <SegmentedControl
      styles={styles}
      fullWidth={!siteRule}
      data={data}
      value={data[selected]}
      disabled={disabled}
      size={size}
      withItemsBorders={false}
    />
  );
}
