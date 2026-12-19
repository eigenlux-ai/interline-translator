import { createTheme, SegmentedControl, virtualColor } from '@mantine/core';
import { charcoal, cinnabarDark, cinnabarLight, dangerDark, dangerLight, sand } from './palette.js';

export const interlineTheme = createTheme({
  primaryColor: 'cinnabar',
  primaryShade: 6,
  colors: {
    cinnabarLight,
    cinnabarDark,
    cinnabar: virtualColor({ name: 'cinnabar', light: 'cinnabarLight', dark: 'cinnabarDark' }),
    dangerLight,
    dangerDark,
    danger: virtualColor({ name: 'danger', light: 'dangerLight', dark: 'dangerDark' }),
    dark: charcoal,
  },
  black: sand[9],
  fontFamily: '"Hanken Grotesk", ui-sans-serif, system-ui, sans-serif',
  fontFamilyMonospace: '"Spline Sans Mono", ui-monospace, monospace',
  defaultRadius: 'sm',
  radius: { xs: '4px', sm: '6px', md: '9px', lg: '14px', xl: '20px' },
  shadows: {
    xs: '0 1px 2px rgba(81,55,31,.04), 0 1px 3px rgba(81,55,31,.06)',
  },
  components: {
    SegmentedControl: SegmentedControl.extend({
      styles: {
        root: {
          backgroundColor: 'var(--interline-segment-track)',
          border: '1px solid var(--interline-segment-border)',
          '--sc-color': 'var(--interline-segment-selected)',
        },
      },
    }),
  },
});

// Match the ui and uiDark roles in tokens/colors.elyx and tokens/dark.elyx.
// Mantine uses the gray ramp for light controls and the dark ramp for dark controls.
function controlColors(dark) {
  const ink = dark ? charcoal[0] : sand[9];
  const faint = dark ? charcoal[3] : sand[5];
  const muted = dark ? charcoal[6] : sand[1];
  const danger = dark ? dangerDark[3] : dangerLight[6];
  const accent = dark ? '#F28B76' : cinnabarLight[8];

  return {
    '--mantine-color-body': dark ? charcoal[8] : '#FCFAF7',
    '--mantine-color-text': ink,
    '--mantine-color-dimmed': dark ? charcoal[2] : sand[6],
    '--mantine-color-error': danger,
    '--mantine-color-danger-text': danger,
    '--mantine-color-placeholder': faint,
    '--mantine-color-default': dark ? charcoal[7] : '#FFFFFF',
    '--mantine-color-default-color': ink,
    '--mantine-color-default-hover': muted,
    '--mantine-color-default-border': dark ? charcoal[4] : sand[4],
    '--mantine-color-disabled': muted,
    '--mantine-color-disabled-color': faint,
    '--mantine-color-cinnabar-text': accent,
    '--mantine-color-cinnabar-light': dark ? '#382417' : '#FBEEE8',
    '--mantine-color-cinnabar-light-hover': dark ? '#49301B' : '#F7E2D6',
    '--mantine-primary-color-filled': 'var(--mantine-color-cinnabar-filled)',
    '--mantine-color-cinnabar-filled': '#B63E2A',
    '--mantine-color-cinnabar-filled-hover': dark ? '#C44732' : '#9F3323',
    '--interline-hair': dark ? 'rgba(245,222,185,.13)' : 'rgba(81,55,31,.12)',
    '--interline-gloss': dark ? '#E0CFB7' : sand[7],
    '--interline-segment-track': dark ? charcoal[6] : '#F3EDE7',
    '--interline-segment-border': dark ? charcoal[4] : '#E5DAD0',
    '--interline-segment-selected': dark ? '#85551F' : '#FFFFFF',
    '--interline-focus': accent,
    '--interline-accent-ink': accent,
  };
}

export const interlineCssVariables = () => ({
  variables: {},
  light: {
    ...Object.fromEntries(sand.map((shade, i) => ['--mantine-color-gray-' + i, shade])),
    ...controlColors(false),
  },
  dark: controlColors(true),
});
