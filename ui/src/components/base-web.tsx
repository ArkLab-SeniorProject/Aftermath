import { useStyletron } from 'baseui';
import { Block } from 'baseui/block';
import { Button as BaseButton, KIND, SHAPE, SIZE } from 'baseui/button';
import { Checkbox as BaseCheckbox } from 'baseui/checkbox';
import { mergeOverrides } from 'baseui/helpers/overrides';
import { Input as BaseInput } from 'baseui/input';
import { Modal } from 'baseui/modal';
import { Radio as BaseRadio, RadioGroup as BaseRadioGroup } from 'baseui/radio';
import { Spinner } from 'baseui/spinner';
import React from 'react';
import type { StyleObject } from 'styletron-standard';
import { radii, typography } from '../theme';

type StyleMap = Record<string, unknown>;
type SxProp = StyleMap | ((theme: unknown) => StyleMap);

const spacingKeys: Record<string, string[]> = {
  p: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'],
  px: ['paddingLeft', 'paddingRight'],
  py: ['paddingTop', 'paddingBottom'],
  pt: ['paddingTop'],
  pb: ['paddingBottom'],
  pl: ['paddingLeft'],
  pr: ['paddingRight'],
  m: ['marginTop', 'marginRight', 'marginBottom', 'marginLeft'],
  mx: ['marginLeft', 'marginRight'],
  my: ['marginTop', 'marginBottom'],
  mt: ['marginTop'],
  mb: ['marginBottom'],
  ml: ['marginLeft'],
  mr: ['marginRight'],
};

function cssValue(property: string, value: unknown): StyleObject[string] {
  if (
    typeof value === 'number' &&
    [
      'padding',
      'paddingLeft',
      'paddingRight',
      'paddingTop',
      'paddingBottom',
      'margin',
      'marginLeft',
      'marginRight',
      'marginTop',
      'marginBottom',
      'gap',
      'rowGap',
      'columnGap',
    ].includes(property)
  ) {
    return `${value * 8}px`;
  }
  if (
    typeof value === 'number' &&
    ['width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight', 'borderRadius'].includes(
      property
    )
  ) {
    return `${value}px`;
  }
  if (typeof value === 'string') return value as string;
  if (typeof value === 'boolean' || value === undefined || value === null) return undefined;
  return value as StyleObject[string];
}

function toStyle(sx?: SxProp, defaults: StyleMap = {}): StyleObject {
  const source = typeof sx === 'function' ? sx({}) : sx;
  const result: StyleObject = {};
  const values = { ...defaults, ...source };
  const breakpoints: Record<string, string> = {
    xs: '0px',
    sm: '600px',
    md: '900px',
    lg: '1200px',
    xl: '1536px',
  };

  for (const [rawKey, rawValue] of Object.entries(values)) {
    const keys = spacingKeys[rawKey] ?? [rawKey === 'bgcolor' ? 'backgroundColor' : rawKey];
    if (rawKey.startsWith('&') && typeof rawValue === 'object' && rawValue !== null) {
      result[rawKey] = toStyle(rawValue as StyleMap);
      continue;
    }
    if (rawKey === 'border' && (typeof rawValue === 'string' || typeof rawValue === 'number')) {
      if (rawValue === 0) {
        result.borderWidth = 0;
        result.borderStyle = 'none';
      } else {
        const parts = String(rawValue).split(' ');
        const width = parts.find((part) => /^\d/.test(part));
        const style = parts.find((part) =>
          [
            'dashed',
            'dotted',
            'double',
            'groove',
            'hidden',
            'inset',
            'none',
            'outset',
            'ridge',
            'solid',
          ].includes(part)
        );
        const color = parts.filter((part) => part !== width && part !== style).join(' ');
        result.borderWidth = width ?? '1px';
        result.borderStyle = style ?? 'solid';
        if (color) result.borderColor = color;
        else if (rawValue === 1) result.borderColor = 'var(--border-default)';
      }
      continue;
    }
    if (typeof rawValue === 'object' && rawValue !== null && !Array.isArray(rawValue)) {
      for (const [breakpoint, breakpointValue] of Object.entries(rawValue)) {
        const minWidth = breakpoints[breakpoint];
        if (minWidth) {
          const query = breakpoint === 'xs' ? undefined : `@media (min-width: ${minWidth})`;
          const rules = query ? (result[query] as StyleObject | undefined) : result;
          const breakpointRules = {
            ...rules,
            ...Object.fromEntries(keys.map((key) => [key, cssValue(key, breakpointValue)])),
          };
          if (query) result[query] = breakpointRules;
          else Object.assign(result, breakpointRules);
        } else {
          result[breakpoint] = toStyle(breakpointValue as StyleMap);
        }
      }
      continue;
    }
    for (const key of keys) {
      result[key] = cssValue(key, rawValue);
    }
  }
  return result;
}

type BoxProps = Omit<React.HTMLAttributes<HTMLElement>, 'onSubmit' | 'onClick'> & {
  children?: React.ReactNode;
  component?: keyof React.JSX.IntrinsicElements & string;
  sx?: SxProp;
  href?: string;
  target?: string;
  rel?: string;
  noValidate?: boolean;
  onClick?: React.MouseEventHandler<HTMLElement>;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
};

export function Box({ component = 'div', sx, children, ...props }: BoxProps) {
  const [css] = useStyletron();
  const { className, ...rest } = props;
  return React.createElement(
    component,
    { ...rest, className: [className, css(toStyle(sx))].filter(Boolean).join(' ') },
    children
  );
}

type TypographyProps = BoxProps & {
  variant?: string;
  color?: string;
  fontWeight?: number | string;
  align?: 'left' | 'center' | 'right' | 'justify';
  gutterBottom?: boolean;
};

const typographyVariants: Record<string, StyleMap> = {
  h1: typography.h1,
  h2: typography.h2,
  h3: typography.h3,
  h4: typography.h4,
  h5: { fontSize: '1.25rem', lineHeight: 1.4, fontWeight: 600 },
  h6: { fontSize: '1.125rem', lineHeight: 1.45, fontWeight: 600 },
  subtitle1: typography.bodyDefault,
  subtitle2: typography.bodySmallDefault,
  buttonLabel: typography.buttonLabel,
  body: typography.bodyDefault,
  bodysmall: typography.bodySmallDefault,
  caption: typography.captionDefault,
  overline: { ...typography.bodySmallDefault, textTransform: 'uppercase' },
};

const variantTags: Record<string, keyof React.JSX.IntrinsicElements & string> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  subtitle1: 'p',
  subtitle2: 'p',
  body: 'p',
  bodysmall: 'p',
  caption: 'p',
  overline: 'p',
};

export function Typography({
  variant = 'body',
  component,
  color,
  fontWeight,
  align,
  gutterBottom,
  sx,
  children,
  ...props
}: TypographyProps) {
  const baseStyle: StyleMap = {
    marginTop: 0,
    marginRight: 0,
    marginBottom: gutterBottom ? '0.35em' : 0,
    marginLeft: 0,
    fontFamily: 'inherit',
    textAlign: align,
    fontWeight,
    ...typographyVariants[variant],
  };
  if (color) baseStyle.color = color;
  return React.createElement(
    Box,
    {
      component: component ?? variantTags[variant] ?? 'span',
      sx: { ...baseStyle, ...sx },
      ...props,
    },
    children
  );
}

type BaseButtonProps = React.ComponentProps<typeof BaseButton>;
type ButtonProps = Omit<BaseButtonProps, 'kind' | 'size' | 'startEnhancer' | 'endEnhancer'> & {
  variant?: 'contained' | 'outlined' | 'text';
  size?: 'small' | 'medium' | 'large';
  color?: string;
  fullWidth?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  sx?: SxProp;
};

export function Button({
  variant = 'contained',
  size = 'medium',
  color,
  fullWidth,
  startIcon,
  endIcon,
  sx,
  children,
  ...props
}: ButtonProps) {
  const outlined = variant === 'outlined';
  const kind =
    color === 'error'
      ? variant === 'contained'
        ? KIND.dangerPrimary
        : variant === 'outlined'
          ? KIND.dangerSecondary
          : KIND.dangerTertiary
      : color === 'inherit'
        ? KIND.tertiary
        : variant === 'contained'
          ? KIND.primary
          : variant === 'outlined'
            ? KIND.secondary
            : KIND.tertiary;
  return (
    <BaseButton
      kind={kind}
      shape={SHAPE.pill}
      size={size === 'small' ? SIZE.compact : size === 'large' ? SIZE.large : SIZE.default}
      startEnhancer={startIcon}
      endEnhancer={endIcon}
      overrides={{
        BaseButton: {
          style: {
            ...typography.buttonLabel,
            width: fullWidth ? '100%' : undefined,
            ...(outlined
              ? {
                  color:
                    color === 'inherit'
                      ? 'inherit'
                      : color === 'error'
                        ? 'var(--status-alert-default)'
                        : 'var(--action-primary-default)',
                  backgroundColor: 'transparent',
                  boxShadow: 'inset 0 0 0 1px currentColor',
                  ':hover': {
                    backgroundColor: 'color-mix(in srgb, var(--text-primary) 4%, transparent)',
                  },
                }
              : color === 'inherit'
                ? { color: 'inherit', backgroundColor: 'transparent' }
                : {}),
            ':disabled': {
              color: 'var(--text-disabled)',
              backgroundColor: 'var(--action-disabled-bg)',
              opacity: 1,
              cursor: 'not-allowed',
            },
            ...toStyle(sx),
          },
        },
      }}
      {...props}
    >
      {children}
    </BaseButton>
  );
}

type IconButtonProps = ButtonProps & { 'aria-label': string; edge?: string };

export function IconButton({ sx, children, ...props }: IconButtonProps) {
  return (
    <BaseButton
      kind={KIND.tertiary}
      shape={SHAPE.circle}
      size={SIZE.compact}
      overrides={{ BaseButton: { style: toStyle(sx) } }}
      {...props}
    >
      {children}
    </BaseButton>
  );
}

type TextFieldProps = Omit<React.ComponentProps<typeof BaseInput>, 'overrides'> & {
  label?: React.ReactNode;
  helperText?: React.ReactNode;
  fullWidth?: boolean;
  error?: boolean;
  sx?: SxProp;
  inputProps?: Pick<
    React.InputHTMLAttributes<HTMLInputElement>,
    'inputMode' | 'maxLength' | 'autoComplete'
  >;
};

export function TextField({
  label,
  helperText,
  fullWidth,
  error,
  sx,
  inputProps,
  ...props
}: TextFieldProps) {
  return (
    <Box
      component={label ? 'label' : 'div'}
      sx={{
        display: 'block',
        width: fullWidth ? '100%' : undefined,
        maxWidth: '100%',
        ...sx,
      }}
    >
      {label && (
        <Typography component='span' variant='subtitle2' sx={{ display: 'block', mb: 0.5 }}>
          {label}
        </Typography>
      )}
      <BaseInput
        {...props}
        {...inputProps}
        error={error}
        overrides={{
          Root: {
            style: ({ $error }: { $error?: boolean }) => ({
              width: '100%',
              paddingRight: 0,
              backgroundColor: 'var(--surface-default)',
              borderTopColor: $error ? 'var(--status-active-border)' : 'var(--border-strong)',
              borderRightColor: $error ? 'var(--status-active-border)' : 'var(--border-strong)',
              borderBottomColor: $error ? 'var(--status-active-border)' : 'var(--border-strong)',
              borderLeftColor: $error ? 'var(--status-active-border)' : 'var(--border-strong)',
              borderTopWidth: '2px',
              borderRightWidth: '2px',
              borderBottomWidth: '2px',
              borderLeftWidth: '2px',
              borderTopStyle: 'solid',
              borderRightStyle: 'solid',
              borderBottomStyle: 'solid',
              borderLeftStyle: 'solid',
              borderRadius: radii.control,
              ':focus-within': {
                borderColor: $error ? 'var(--status-active-border)' : 'var(--border-focus)',
              },
            }),
          },
          InputContainer: {
            style: {
              borderRadius: radii.control,
              backgroundColor: 'var(--surface-default)',
              borderLeftWidth: '0px',
              borderRightWidth: '0px',
              borderTopWidth: '0px',
              borderBottomWidth: '0px',
            },
          },
          Input: {
            style: {
              fontFamily: 'inherit',
              color: 'var(--text-primary)',
              backgroundColor: 'var(--surface-default)',
            },
          },
        }}
      />
      {helperText && (
        <Typography variant='subtitle2' sx={{ mt: 0.5, color: 'var(--text-primary)' }}>
          {helperText}
        </Typography>
      )}
    </Box>
  );
}

type SurfaceProps = BoxProps & { elevation?: number; variant?: string };

export function Paper({ sx, elevation: _elevation, variant: _variant, ...props }: SurfaceProps) {
  return (
    <Box
      sx={{
        backgroundColor: 'var(--surface-default)',
        border: '1px solid var(--border-default)',
        borderRadius: radii.card,
        ...sx,
      }}
      {...props}
    />
  );
}

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'onSubmit'> & {
  component?: keyof React.JSX.IntrinsicElements & string;
  variant?: string;
  underline?: 'always' | 'hover' | 'none';
  color?: string;
  sx?: SxProp;
};

export function Link({
  component = 'a',
  underline = 'hover',
  color,
  sx,
  children,
  ...props
}: LinkProps) {
  return (
    <Box
      component={component}
      sx={{
        color: color ?? 'var(--text-primary)',
        textDecoration:
          underline === 'none' ? 'none' : underline === 'always' ? 'underline' : 'none',
        cursor: 'pointer',
        ...(component === 'button'
          ? {
              padding: 0,
              border: 0,
              backgroundColor: 'transparent',
              fontFamily: 'inherit',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              lineHeight: 'inherit',
            }
          : {}),
        ...(underline === 'hover' ? { '&:hover': { textDecoration: 'underline' } } : {}),
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}

type AlertProps = BoxProps & {
  severity?: 'error' | 'success' | 'warning' | 'info';
  action?: React.ReactNode;
};

export function Alert({ severity = 'info', action, sx, children, ...props }: AlertProps) {
  const palette = {
    error: { color: 'var(--status-alert-text)', backgroundColor: 'var(--status-alert-bg)' },
    success: {
      color: 'var(--status-success-default)',
      backgroundColor: 'var(--status-success-bg)',
    },
    warning: { color: 'var(--status-warning-text)', backgroundColor: 'var(--status-warning-bg)' },
    info: { color: 'var(--primary-600)', backgroundColor: 'var(--primary-50)' },
  }[severity];
  return (
    <Box
      role='alert'
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        p: 2,
        borderRadius: '8px',
        ...palette,
        ...sx,
      }}
      {...props}
    >
      <span>{children}</span>
      {action}
    </Box>
  );
}

type ProgressProps = {
  value?: number;
  size?: number;
  variant?: string;
  color?: string;
  sx?: SxProp;
  'aria-label'?: string;
};

export function CircularProgress({ size = 40, sx, 'aria-label': ariaLabel }: ProgressProps) {
  return <Spinner aria-label={ariaLabel} $size={`${size}px`} $style={toStyle(sx)} />;
}

export function LinearProgress({ value = 0, sx }: ProgressProps) {
  return (
    <Box
      role='progressbar'
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      sx={{
        height: '6px',
        backgroundColor: 'var(--action-disabled-bg)',
        borderRadius: radii.pill,
        overflow: 'hidden',
        ...sx,
      }}
    >
      <Box
        sx={{
          height: '100%',
          width: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: 'var(--text-primary)',
        }}
      />
    </Box>
  );
}

type CheckboxProps = React.ComponentProps<typeof BaseCheckbox>;

type CheckboxCheckmarkStyleProps = {
  $checked: boolean;
  $disabled: boolean;
  $error: boolean;
  $isIndeterminate: boolean;
  $theme: {
    colors: {
      tickMarkFill: string;
      tickMarkFillDisabled: string;
      tickMarkFillError: string;
    };
  };
};

function checkboxCheckmarkStyle({
  $checked,
  $disabled,
  $error,
  $isIndeterminate,
  $theme,
}: CheckboxCheckmarkStyleProps): StyleObject {
  const markColor = $disabled
    ? $theme.colors.tickMarkFillDisabled
    : $error
      ? $theme.colors.tickMarkFillError
      : $theme.colors.tickMarkFill;

  return {
    backgroundImage: 'none',
    position: 'relative',
    ':after': {
      content: $checked || $isIndeterminate ? '""' : 'none',
      position: 'absolute',
      width: $isIndeterminate ? '8px' : '5px',
      height: $isIndeterminate ? '0' : '9px',
      top: '50%',
      left: '50%',
      borderRight: $isIndeterminate ? 'none' : `2px solid ${markColor}`,
      borderBottom: `2px solid ${markColor}`,
      transform: $isIndeterminate ? 'translate(-50%, -50%)' : 'translate(-50%, -65%) rotate(45deg)',
      boxSizing: 'border-box',
    },
  };
}

export function Checkbox({ overrides, ...props }: CheckboxProps) {
  return (
    <BaseCheckbox
      {...props}
      overrides={mergeOverrides(
        {
          Root: {
            style: () => ({
              display: 'flex',
              alignItems: 'center',
            }),
          },
          Checkmark: {
            style: (params: CheckboxCheckmarkStyleProps) => ({
              ...checkboxCheckmarkStyle(params),
              left: 0,
              top: 0,
            }),
          },
        },
        overrides
      )}
    />
  );
}

type RadioProps = React.ComponentProps<typeof BaseRadio>;

export function Radio(props: RadioProps) {
  return <BaseRadio {...props} />;
}

type RadioGroupProps = React.ComponentProps<typeof BaseRadioGroup>;

export function RadioGroup({ children, ...props }: RadioGroupProps) {
  const radioChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement<FormControlLabelProps>(child) || child.type !== FormControlLabel) {
      return child;
    }

    const { control, label, value, sx } = child.props;
    if (!React.isValidElement<RadioProps>(control)) return child;

    const radioProps = control.props;
    return (
      <BaseRadio
        key={child.key ?? value ?? radioProps.value}
        {...radioProps}
        value={value ?? radioProps.value}
        overrides={{
          ...radioProps.overrides,
          Root: { style: toStyle(sx) },
        }}
      >
        {label}
      </BaseRadio>
    );
  });

  return <BaseRadioGroup {...props}>{radioChildren ?? []}</BaseRadioGroup>;
}

type FormControlLabelProps = {
  control: React.ReactNode;
  label: React.ReactNode;
  value?: string;
  sx?: SxProp;
};

type LabelControlProps = { children?: React.ReactNode; value?: string };

export function FormControlLabel({ control, label, value, sx }: FormControlLabelProps) {
  const labeledControl = React.isValidElement<LabelControlProps>(control)
    ? React.cloneElement(control, { children: label, ...(value === undefined ? {} : { value }) })
    : control;
  return (
    <Box
      sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', my: '6px', ...sx }}
    >
      {labeledControl}
    </Box>
  );
}

export function FormGroup({ children, sx }: BoxProps) {
  return <Box sx={{ display: 'flex', flexDirection: 'column', ...sx }}>{children}</Box>;
}

type ChipProps = {
  label: React.ReactNode;
  size?: 'small' | 'medium';
  color?: string;
  variant?: string;
};

export function Chip({ label, color = 'primary' }: ChipProps) {
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        px: 1.25,
        py: 0.25,
        borderRadius: radii.pill,
        border: '1px solid var(--border-default)',
        color:
          color === 'primary'
            ? 'var(--text-primary)'
            : color === 'success'
              ? 'var(--status-success-default)'
              : 'var(--text-secondary)',
        fontSize: '0.75rem',
      }}
    >
      {label}
    </Box>
  );
}

type AvatarProps = { children?: React.ReactNode; sx?: SxProp };

export function Avatar({ children, sx }: AvatarProps) {
  return (
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: '50%',
        backgroundColor: 'var(--neutral-100)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

export function Divider({ sx }: { sx?: SxProp }) {
  return (
    <Block
      as='hr'
      $style={{ border: 0, borderTop: '1px solid var(--border-default)', ...toStyle(sx) }}
    />
  );
}

export function List({ children, sx, disablePadding }: BoxProps & { disablePadding?: boolean }) {
  return (
    <Box component='ul' sx={{ listStyle: 'none', p: disablePadding ? 0 : 1, m: 0, ...sx }}>
      {children}
    </Box>
  );
}

type ListItemProps = BoxProps & {
  disablePadding?: boolean;
  divider?: boolean;
  secondaryAction?: React.ReactNode;
};

export function ListItem({
  children,
  disablePadding,
  divider,
  secondaryAction,
  sx,
  ...props
}: ListItemProps) {
  return (
    <Box
      component='li'
      sx={{
        display: 'flex',
        alignItems: 'center',
        p: disablePadding ? 0 : 1,
        borderBottom: divider ? '1px solid var(--border-default)' : undefined,
        ...sx,
      }}
      {...props}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
      {secondaryAction}
    </Box>
  );
}

export function ListItemButton({
  children,
  onClick,
  selected,
}: Omit<BoxProps, 'onClick'> & { onClick?: BaseButtonProps['onClick']; selected?: boolean }) {
  return (
    <Button
      variant='text'
      fullWidth
      onClick={onClick}
      sx={{
        display: 'flex',
        justifyContent: 'flex-start',
        textAlign: 'left',
        px: 2,
        py: 1.5,
        backgroundColor: selected ? 'var(--action-primary-subtle)' : 'transparent',
      }}
    >
      {children}
    </Button>
  );
}

export function ListItemIcon({ children }: { children?: React.ReactNode }) {
  return <Box sx={{ display: 'inline-flex', alignItems: 'center', mr: 2 }}>{children}</Box>;
}

export function ListItemText({
  primary,
  secondary,
}: { primary: React.ReactNode; secondary?: React.ReactNode }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <Box>{primary}</Box>
      {secondary && (
        <Box sx={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{secondary}</Box>
      )}
    </Box>
  );
}

type ModalDialogProps = {
  open?: boolean;
  children?: React.ReactNode;
  onClose?: React.ComponentProps<typeof Modal>['onClose'];
  disableEscapeKeyDown?: boolean;
  backdropColor?: string;
  size?: string;
  sx?: SxProp;
};

export function Dialog({
  open,
  children,
  onClose,
  disableEscapeKeyDown,
  backdropColor,
  size = 'min(560px, calc(100vw - 48px))',
  sx,
}: ModalDialogProps) {
  return (
    <Modal
      isOpen={Boolean(open)}
      closeable={!disableEscapeKeyDown}
      onClose={onClose}
      size={size}
      overrides={{
        Root: { style: { zIndex: 1300 } },
        ...(backdropColor
          ? { DialogContainer: { style: { backgroundColor: backdropColor } } }
          : {}),
      }}
    >
      <Box
        sx={{
          width: '100%',
          boxSizing: 'border-box',
          p: 3,
          borderRadius: radii.card,
          backgroundColor: 'var(--surface-default)',
          boxShadow: '0 12px 40px color-mix(in srgb, var(--neutral-950) 20%, transparent)',
          ...sx,
        }}
      >
        {children}
      </Box>
    </Modal>
  );
}

export function DialogTitle({ children, sx }: { children?: React.ReactNode; sx?: SxProp }) {
  return (
    <Typography variant='h5' component='h2' sx={{ mb: 2, ...sx }}>
      {children}
    </Typography>
  );
}

export function DialogContent({ children }: { children?: React.ReactNode }) {
  return <Box sx={{ mb: 2 }}>{children}</Box>;
}

export function DialogContentText({ children, sx }: BoxProps) {
  return (
    <Typography variant='bodysmall' sx={{ color: 'var(--text-secondary)', ...sx }}>
      {children}
    </Typography>
  );
}

export function DialogActions({ children, sx }: { children?: React.ReactNode; sx?: SxProp }) {
  return <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, ...sx }}>{children}</Box>;
}

export function FieldError({
  id,
  children,
  sx,
}: {
  id?: string;
  children: React.ReactNode;
  sx?: SxProp;
}) {
  return (
    <Typography
      id={id}
      variant='bodysmall'
      role='alert'
      sx={{ color: 'var(--red-500)', fontStyle: 'italic', mt: 0.5, ...sx }}
    >
      {children}
    </Typography>
  );
}

export function TextAction({
  onClick,
  disabled,
  children,
  sx,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  sx?: SxProp;
}) {
  const [css] = useStyletron();
  const styles = toStyle({
    textDecoration: 'underline',
    cursor: disabled ? 'default' : 'pointer',
    opacity: disabled ? 0.5 : 1,
    textAlign: 'center',
    py: 1,
    ...sx,
  });
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onClick}
      className={css({
        ...styles,
        background: 'none',
        border: 'none',
        padding: 0,
        margin: 0,
        fontFamily: 'inherit',
        fontSize: 'inherit',
        color: 'var(--text-secondary)',
        width: '100%',
        ...typographyVariants.bodysmall,
      })}
    >
      {children}
    </button>
  );
}
