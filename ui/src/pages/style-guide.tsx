import { Block } from 'baseui/block';
import { Button, KIND } from 'baseui/button';
import { Checkbox } from 'baseui/checkbox';
import { Input } from 'baseui/input';
import { Radio, RadioGroup } from 'baseui/radio';
import { Spinner } from 'baseui/spinner';
import { useState } from 'react';
import { colors, heroPattern, radii } from '../theme';

const sectionStyle = {
  padding: '24px',
  border: `1px solid ${colors.border}`,
  borderRadius: radii.card,
  backgroundColor: colors.surface,
};

export default function StyleGuideRoute() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [checked, setChecked] = useState(true);
  const [radioValue, setRadioValue] = useState('one');

  return (
    <Block
      $style={{
        maxWidth: '960px',
        margin: '0 auto',
        padding: '32px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        fontFamily: 'Inter, Arial, sans-serif',
        color: colors.black,
      }}
    >
      <Block as='h1' $style={{ margin: 0, fontSize: '2rem' }}>
        Base Web style guide
      </Block>
      <Block as='p' $style={{ margin: 0, color: colors.mediumGray }}>
        Reference for the shared Aftermath palette, patterned hero, and Base Web components.
      </Block>

      <Block $style={sectionStyle}>
        <Block as='h2' $style={{ margin: '0 0 16px', fontSize: '1.25rem' }}>
          Shared color and shape tokens
        </Block>
        <Block $style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          {Object.entries({
            Brand: colors.teal,
            'Pale blue': colors.paleBlue,
            Ink: colors.black,
            Text: colors.darkGray,
            Muted: colors.mediumGray,
            Canvas: colors.canvas,
            Surface: colors.surface,
            Border: colors.border,
          }).map(([label, color]) => (
            <Block
              key={label}
              $style={{
                minWidth: '120px',
                padding: '12px',
                border: `1px solid ${colors.border}`,
                borderRadius: radii.control,
                backgroundColor: color,
                color: color === colors.black ? colors.white : colors.black,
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
          backgroundColor: colors.paleBlue,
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
          <Button kind={KIND.primary}>Primary action</Button>
          <Button kind={KIND.secondary}>Secondary action</Button>
          <Button kind={KIND.tertiary}>Tertiary action</Button>
          <Button disabled>Disabled</Button>
          <Button onClick={() => setDialogOpen((open) => !open)}>Toggle inline message</Button>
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
              backgroundColor: '#e5e5e5',
              overflow: 'hidden',
            }}
          >
            <Block $style={{ width: '65%', height: '100%', backgroundColor: '#1a1a1a' }} />
          </Block>
          <Block $style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Spinner $size='24px' />
            <Block as='span' $style={{ color: '#176b37' }}>
              Ready
            </Block>
            <Block as='span' $style={{ color: '#7a4d00' }}>
              In progress
            </Block>
          </Block>
        </Block>
      </Block>
    </Block>
  );
}
