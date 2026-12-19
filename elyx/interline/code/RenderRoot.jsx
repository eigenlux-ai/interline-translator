import { MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import { interlineCssVariables, interlineTheme } from './theme.js';
import './preview.css';

// Elyx renders each instance in isolation. Scope variables to its actual root,
// since the document element doesn't receive Mantine's color scheme attribute.
export function RenderRoot({ children, colorScheme }) {
  return (
    <MantineProvider
      theme={interlineTheme}
      cssVariablesResolver={interlineCssVariables}
      cssVariablesSelector=".interline-preview"
      deduplicateCssVariables={false}
      forceColorScheme={colorScheme}
    >
      <div className="interline-preview" data-mantine-color-scheme={colorScheme}>
        {children}
      </div>
    </MantineProvider>
  );
}
