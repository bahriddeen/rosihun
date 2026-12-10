/**
 * Owner rule 6: no hard-coded UI text. Words shown on screen or read by a screen reader go through
 * i18next (t('…')), so they exist in Uzbek, Turkish and Arabic. Text without letters (" · ", "/",
 * numbers) is allowed. A brand mark or decorative Arabic may opt out with an eslint-disable comment
 * that says why.
 */
const LETTER = /\p{L}/u;
// Props that hold words for the user (shown or read aloud).
const TEXT_PROPS = new Set([
  'label',
  'title',
  'subtitle',
  'placeholder',
  'accessibilityLabel',
  'accessibilityHint',
  'message',
  'hint',
]);

/**
 * The words in a string or template literal (template parts only: `${n} / ${m}` has none), also
 * inside `a ? 'x' : 'y'`, `a && 'x'` and `a ?? 'x'`.
 */
function wordsIn(node) {
  if (!node) return '';
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral') return node.quasis.map((q) => q.value.cooked ?? '').join('');
  if (node.type === 'ConditionalExpression') {
    return `${wordsIn(node.consequent)} ${wordsIn(node.alternate)}`;
  }
  if (node.type === 'LogicalExpression') return `${wordsIn(node.left)} ${wordsIn(node.right)}`;
  return '';
}

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'UI text must come from the translations (t()), not be written in code' },
    messages: {
      hardcoded:
        'Hard-coded UI text "{{text}}": add it to the uz, tr and ar locales and use t(…) (AGENTS.md rule 6).',
    },
    schema: [],
  },
  create(context) {
    const report = (node, text) =>
      context.report({ node, messageId: 'hardcoded', data: { text: text.trim().slice(0, 40) } });
    return {
      JSXText(node) {
        if (!LETTER.test(node.value)) return;
        // Point at the words, not the line break before them, so a disable comment can sit just above.
        const start = node.range[0] + node.value.search(/\S/);
        context.report({
          loc: context.sourceCode.getLocFromIndex(start),
          messageId: 'hardcoded',
          data: { text: node.value.trim().slice(0, 40) },
        });
      },
      JSXExpressionContainer(node) {
        if (node.parent.type !== 'JSXElement' && node.parent.type !== 'JSXFragment') return;
        const text = wordsIn(node.expression);
        if (LETTER.test(text)) report(node, text);
      },
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !TEXT_PROPS.has(node.name.name)) return;
        const value =
          node.value?.type === 'JSXExpressionContainer' ? node.value.expression : node.value;
        const text = wordsIn(value);
        if (LETTER.test(text)) report(node, text);
      },
    };
  },
};
