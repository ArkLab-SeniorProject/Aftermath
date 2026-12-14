import { Block } from 'baseui/block';
import { Button as BaseButton, KIND } from 'baseui/button';
import { Input } from 'baseui/input';
import { Radio, RadioGroup } from 'baseui/radio';
import { Spinner } from 'baseui/spinner';
import { useState } from 'react';
import { Button, Checkbox } from '../components/base-web';
import { heroPattern, radii } from '../theme';

const sectionStyle = {
  padding: '24px',
  border: '1px solid var(--border-default)',
  borderRadius: radii.card,
  backgroundColor: 'var(--surface-default)',
};

export default function StyleGuideRoute() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [checked, setChecked] = useState(true);
  const [radioValue, setRadioValue] = useState('one');
  const colorSwatches = [
    {
      label: 'Brand',
      color: 'var(--action-primary-default)',
      textColor: 'var(--action-primary-on)',
    },
    { label: 'Pale blue', color: 'var(--action-primary-subtle)', textColor: 'var(--text-primary)' },
    { label: 'Ink', color: 'var(--neutral-950)', textColor: 'var(--neutral-50)' },
    { label: 'Text', color: 'var(--neutral-800)', textColor: 'var(--neutral-50)' },
    { label: 'Muted', color: 'var(--neutral-700)', textColor: 'var(--neutral-50)' },
    { label: 'Canvas', color: 'var(--background-page)', textColor: 'var(--text-primary)' },
    { label: 'Surface', color: 'var(--surface-default)', textColor: 'var(--text-primary)' },
    { label: 'Border', color: 'var(--border-default)', textColor: 'var(--text-primary)' },
  ];

  return (
    <Block
      $style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '32px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        fontFamily: 'var(--font-family-body)',
        color: 'var(--text-primary)',
      }}
    >
      <Block as='h1' $style={{ margin: 0, fontSize: '2rem' }}>
        Base Web style guide
      </Block>
      <Block as='p' $style={{ margin: 0, color: 'var(--text-tertiary)' }}>
        Reference for the shared Aftermath palette, patterned hero, and Base Web components.
      </Block>

      <Block $style={sectionStyle}>
        <Block as='h2' $style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
          Shared color and shape tokens
        </Block>
        <Block $style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          {colorSwatches.map(({ label, color, textColor }) => (
            <Block
              key={label}
              $style={{
                minWidth: '120px',
                padding: '12px',
                border: '1px solid var(--border-default)',
                borderRadius: radii.control,
                backgroundColor: color,
                color: textColor,
              }}
            >
              {label}
            </Block>
          ))}
        </Block>
      </Block>

      <Block
        $style={{
          ...sectionStyle,
          minHeight: '120px',
          backgroundColor: 'var(--action-primary-subtle)',
          backgroundImage: heroPattern,
        }}
      >
        <Block as='h2' $style={{ margin: 0, fontSize: '1.25rem' }}>
          Patterned hero background
        </Block>
      </Block>

      <Block $style={sectionStyle}>
        <Block as='h2' $style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
          Buttons
        </Block>
        <Block $style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <BaseButton kind={KIND.primary}>Primary action</BaseButton>
          <Button variant='outlined'>Secondary action</Button>
          <BaseButton kind={KIND.tertiary}>Tertiary action</BaseButton>
          <BaseButton disabled>Disabled</BaseButton>
          <BaseButton onClick={() => setDialogOpen((open) => !open)}>
            Toggle inline message
          </BaseButton>
        </Block>
        {dialogOpen && (
          <Block as='output' $style={{ marginTop: '16px' }}>
            Base Web buttons use Styletron styling.
          </Block>
        )}
      </Block>

      <Block $style={sectionStyle}>
        <Block as='h2' $style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
          Inputs
        </Block>
        <Block $style={{ maxWidth: '420px', display: 'grid', gap: '12px' }}>
          <Input
            value={inputValue}
            onChange={(event) => setInputValue(event.currentTarget.value)}
            placeholder='Enter text'
            aria-label='Example text input'
          />
          <Checkbox checked={checked} onChange={(event) => setChecked(event.currentTarget.checked)}>
            Checkbox
          </Checkbox>
          <RadioGroup
            value={radioValue}
            onChange={(event) => setRadioValue(event.currentTarget.value)}
            aria-label='Example radio group'
          >
            {[
              <Radio key='one' value='one'>
                Option one
              </Radio>,
              <Radio key='two' value='two'>
                Option two
              </Radio>,
            ]}
          </RadioGroup>
        </Block>
      </Block>

      <Block $style={sectionStyle}>
        <Block as='h2' $style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
          Feedback and status
        </Block>
        <Block $style={{ display: 'grid', gap: '16px' }}>
          <Block
            role='progressbar'
            aria-valuenow={65}
            aria-valuemin={0}
            aria-valuemax={100}
            $style={{
              height: '6px',
              borderRadius: '999px',
              backgroundColor: 'var(--neutral-200)',
              overflow: 'hidden',
            }}
          >
            <Block
              $style={{ width: '65%', height: '100%', backgroundColor: 'var(--text-primary)' }}
            />
          </Block>
          <Block $style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Spinner $size='24px' />
            <Block as='span' $style={{ color: 'var(--status-success-default)' }}>
              Ready
            </Block>
            <Block as='span' $style={{ color: 'var(--status-warning-text)' }}>
              In progress
            </Block>
          </Block>
        </Block>
      </Block>
    </Block>
  );
}
