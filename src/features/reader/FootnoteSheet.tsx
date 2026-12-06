import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';

import { ArabicText } from '@/components/ArabicText';
import { Sheet } from '@/components/Sheet';
import { htmlToPlainText } from '@/content/text/html';
import { useColors } from '@/theme/useColors';

export type Footnote = { number: number; html: string };

/** A footnote of the book, opened by tapping its number in the text: its text in Naskh, in a sheet. */
export function FootnoteSheet({
  footnote,
  harakat,
  onClose,
}: {
  footnote: Footnote | null;
  harakat: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Sheet
      visible={footnote !== null}
      onClose={onClose}
      title={footnote ? t('reader.footnote', { number: footnote.number }) : undefined}
    >
      {footnote ? (
        <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 8 }}>
          <ArabicText font="naskh" size={20} harakat={harakat} style={{ color: colors.ink }}>
            {htmlToPlainText(footnote.html)}
          </ArabicText>
        </ScrollView>
      ) : null}
    </Sheet>
  );
}
