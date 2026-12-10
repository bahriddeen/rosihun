import { RuleTester } from 'eslint';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const rule = require('../../eslint/no-hardcoded-ui-text');

const tester = new RuleTester({
  languageOptions: {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    parser: require('@typescript-eslint/parser'),
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

const error = [{ messageId: 'hardcoded' }];

tester.run('no-hardcoded-ui-text', rule, {
  valid: [
    `<AppText>{t('a.b')}</AppText>`,
    `<AppText>{' · '}</AppText>`,
    `<AppText> · </AppText>`,
    `<Chip label="/" />`,
    'const v = <AppText>{`${n} / ${m}`}</AppText>;',
    `<View testID="profile-row" />`,
    `<View className="flex-1 bg-surface" />`,
    `<Button label={t('save')} title={name} />`,
    `<Segmented value="dark" />`,
    `<Icon name="check" />`,
    `<AppText>{ok ? t('a') : t('b')}</AppText>`,
    `<AppText>{ok && ' · '}</AppText>`,
    `<Chip label={ok ? t('a') : name} />`,
  ],
  invalid: [
    { code: `<AppText>Salom</AppText>`, errors: error },
    // Reported on the words' own line, so a disable comment just above them works.
    { code: `<AppText>\n  Salom\n</AppText>`, errors: [{ messageId: 'hardcoded', line: 2 }] },
    { code: `<AppText>{'Salom'}</AppText>`, errors: error },
    { code: 'const v = <AppText>{`${n} ta savol`}</AppText>;', errors: error },
    { code: `<AppText>عِلْمٌ</AppText>`, errors: error },
    { code: `<Button label="Saqlaş" />`, errors: error },
    { code: `<Sheet title="Til" />`, errors: error },
    { code: `<TextInput placeholder={'Izoh'} />`, errors: error },
    { code: `<Tap accessibilityLabel="Yopiş" />`, errors: error },
    { code: `<Tap accessibilityHint="Oçadi" />`, errors: error },
    { code: `<Row subtitle="Bugun" />`, errors: error },
    { code: `<StateView message="Xato" />`, errors: error },
    // Words hidden in a condition.
    { code: `<AppText>{ok ? 'Ha' : t('no')}</AppText>`, errors: error },
    { code: `<AppText>{ok ? t('yes') : 'Yöq'}</AppText>`, errors: error },
    { code: `<AppText>{ok && 'Tayyor'}</AppText>`, errors: error },
    { code: `<AppText>{name ?? 'Nomsiz'}</AppText>`, errors: error },
    { code: `<Button label={ok ? t('a') : 'Yöq'} />`, errors: error },
    { code: `<Row title={a ? (b ? 'Bir' : t('x')) : t('y')} />`, errors: error },
  ],
});
