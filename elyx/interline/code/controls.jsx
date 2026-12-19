import {
  Button,
  Input,
  Textarea as MantineTextarea,
  NumberInput,
  PasswordInput as Password,
  Select,
  TextInput,
} from '@mantine/core';
import { EyeIcon, EyeOffIcon, LockOpenIcon, PlusIcon, SearchIcon } from './icons.jsx';

export { Autocomplete, MultiSelect, Radio, Switch } from '@mantine/core';
export { NumberInput, TextInput };

// Canvas instances show the saved number, including its stepper limits.
/** @param {import('@mantine/core').NumberInputProps & { value: number, min: number, max: number }} props */
export function PreferenceNumberInput(props) {
  return <NumberInput {...props} clampBehavior="none" />;
}

// Keep the measured widths from the screen. Props on the canvas are scalars,
// including the choice of whether the real button has an icon.
/**
 * @param {{ label?: string, variant?: 'filled'|'default'|'light'|'subtle', size?: 'sm'|'xs'|'compact-sm'|'compact-xs', danger?: boolean, disabled?: boolean, plus?: boolean, mono?: boolean }} props
 */
export function ActionButton({
  label = '保存',
  variant = 'filled',
  size = 'sm',
  danger = false,
  disabled = false,
  plus = false,
  mono = false,
}) {
  return (
    <Button
      fullWidth
      px={0}
      ff={mono ? 'monospace' : undefined}
      fz={mono ? 'xs' : undefined}
      size={size}
      variant={variant}
      color={danger ? 'danger' : undefined}
      disabled={disabled}
      leftSection={plus ? <PlusIcon width={14} height={14} /> : undefined}
    >
      {label}
    </Button>
  );
}

// The open list is a separate connected screen. Only the selected option
// needs to be passed into this closed Select.
export function SelectField({ value = '自动检测', size = 'sm' }) {
  return <Select data={[value]} value={value} size={size} allowDeselect={false} />;
}

export function SearchField({ value = '', placeholder }) {
  return (
    <TextInput
      size="xs"
      leftSection={<SearchIcon width={14} height={14} />}
      value={value}
      placeholder={placeholder}
      readOnly
    />
  );
}

export function InsecureUrlField({ value = '', size = 'xs' }) {
  return <TextInput size={size} leftSection={<LockOpenIcon width={14} height={14} />} value={value} readOnly />;
}

// The default icon's empty SVG path paints a solid square in Elyx.
function VisibilityIcon({ reveal }) {
  return reveal ? <EyeOffIcon /> : <EyeIcon />;
}

export function PasswordInput({ placeholder = 'sk-…', size = 'xs' }) {
  return (
    <Password size={size} placeholder={placeholder} visibilityToggleIcon={VisibilityIcon} visibilityToggleFocusable />
  );
}

// Elyx paints native textarea values as non-wrapping lines and ignores rows.
// Use Mantine's underlying multiline Input with a wrapping text node for
// filled examples to keep the whole sample visible.
export function Textarea({ value = '', placeholder, size = 'sm', rows = 2 }) {
  const styles = rows === 4 ? { input: { height: 101 } } : undefined;
  return value ? (
    <Input component="div" multiline size={size} styles={styles}>
      {value.split('\n').map((line, index) => (
        <div key={index}>{line}</div>
      ))}
    </Input>
  ) : (
    <MantineTextarea size={size} placeholder={placeholder} rows={rows} styles={styles} />
  );
}
