import * as Clipboard from 'expo-clipboard';
import { Redirect } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, Platform, View } from 'react-native';
import type { WebViewMessageEvent } from 'react-native-webview';
import { z } from 'zod';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { isLayoutRTL } from '@/lib/direction';
import { reportError } from '@/lib/reportError';
import { isProductionBuild } from '@/lib/sentry';
import { HIGHLIGHT_COLOURS, type HighlightColour, READER_THEMES } from '@/theme/reader';

import { SelectionToolbar } from '../reader/SelectionToolbar';
import { TypedWebView, type TypedWebViewRef } from '../reader/web/typedWebView';
import { selectionMenuProps } from '../reader/web/selectionMenu';

/** One paragraph of Mukhtasar al-Quduri (quduri-k01-p0003), shortened: harakat, a verse in braces. */
const ARABIC_SAMPLE =
  'قَالَ اللَّهُ تَعَالَى: {يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا قُمْتُمْ إِلَى الصَّلَاةِ فَاغْسِلُوا وُجُوهَكُمْ}. فَفَرْضُ الطَّهَارَةِ: غَسْلُ الْأَعْضَاءِ الثَّلَاثَةِ، وَمَسْحُ الرَّأْسِ. وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ.';

const PAGE_HEIGHT = 340;
const GAP = 8;

const RectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});
type Rect = z.infer<typeof RectSchema>;
const LabMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('selection'), text: z.string(), rect: RectSchema.nullable() }),
  z.object({ type: z.literal('marked'), text: z.string() }),
]);
type LabMessage = z.infer<typeof LabMessageSchema>;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The sample page: reports every selection (text and where it is) and can mark it in a colour. */
function labPage(latin: string): string {
  const { ink, bg } = READER_THEMES.light;
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
  body { margin: 0; padding: 16px 20px; font-family: sans-serif; color: ${ink}; background: ${bg}; }
  p { margin: 0 0 16px; }
  .ar { direction: rtl; text-align: justify; font-size: 22px; line-height: 2; }
  .lat { font-size: 16px; line-height: 1.6; }
</style></head><body>
<p class="ar" lang="ar">${escapeHtml(ARABIC_SAMPLE)}</p>
<p class="lat" lang="uz">${escapeHtml(latin)}</p>
<script>
  var timer = null;
  function send(message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
  document.addEventListener('selectionchange', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var selection = document.getSelection();
      var text = selection ? selection.toString() : '';
      var rect = null;
      if (text && selection.rangeCount) {
        var r = selection.getRangeAt(0).getBoundingClientRect();
        rect = { x: r.left, y: r.top, width: r.width, height: r.height };
      }
      send({ type: 'selection', text: text, rect: rect });
    }, 120);
  });
  window.labMark = function (colour) {
    var selection = document.getSelection();
    var text = selection ? selection.toString() : '';
    if (text && selection.rangeCount) {
      var mark = document.createElement('span');
      mark.style.background = colour;
      try { selection.getRangeAt(0).surroundContents(mark); } catch (e) { mark = null; }
    }
    send({ type: 'marked', text: text });
  };
</script></body></html>`;
}

function parseMessage(data: string): LabMessage | null {
  try {
    const result = LabMessageSchema.safeParse(JSON.parse(data));
    return result.success ? result.data : null;
  } catch (error) {
    reportError(error, 'selectionLab.message');
    return null;
  }
}

type Selection = { text: string; rect: Rect };

/**
 * Test builds only (PLAN.md §7 risk 2): does a long-press in the web view show the phone's own menu,
 * and does the design's toolbar appear over the selection, keep it and receive its text? The answers
 * decide how the reader's highlights work (Phase 3, Task 1).
 */
export function SelectionLabScreen() {
  const { t } = useTranslation();
  const page = useRef<TypedWebViewRef>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [box, setBox] = useState({ width: 0, height: PAGE_HEIGHT });
  const [bar, setBar] = useState({ width: 260, height: 46 });
  if (isProductionBuild()) return <Redirect href="/" />;

  const note = (line: string) => setLog((lines) => [line, ...lines].slice(0, 8));
  const label = (colour: HighlightColour) =>
    t('reader.toolbar.highlight', { colour: t(`notes.${colour}`) });

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'marked') {
      note(`✓ «${message.text}»`);
      return;
    }
    setSelection(message.text && message.rect ? { text: message.text, rect: message.rect } : null);
    if (message.text) note(`«${message.text}»`);
  };
  const onColour = (colour: HighlightColour) => {
    const fill = READER_THEMES.light.highlights[HIGHLIGHT_COLOURS.indexOf(colour)];
    page.current?.injectJavaScript(`window.labMark(${JSON.stringify(fill)}); true;`);
    note(label(colour));
  };
  const onCopy = () => {
    if (!selection) return;
    note(`${t('reader.toolbar.copy')} · «${selection.text}»`);
    Clipboard.setStringAsync(selection.text).catch((error: unknown) =>
      reportError(error, 'selectionLab.copy'),
    );
  };

  // Where the bar goes: 8 pt above the selection (below it when there is no room), inside the box.
  const position = selection
    ? (() => {
        const { rect } = selection;
        const above = rect.y - bar.height - GAP;
        const top = above >= 0 ? above : rect.y + rect.height + GAP;
        const centre = rect.x + rect.width / 2 - bar.width / 2;
        const left = Math.max(GAP, Math.min(centre, box.width - bar.width - GAP));
        return { top, left };
      })()
    : null;

  return (
    <Screen>
      <ScreenHeader title={t('dev.selection')} />
      <AppText size={14} className="mt-1 text-ink2">
        {t('dev.selectionIntro')}
      </AppText>
      <View
        className="mt-4 overflow-hidden rounded-2xl border border-line"
        // Page coordinates count from the left edge in every language.
        style={{ height: PAGE_HEIGHT, direction: 'ltr' }}
        onLayout={(event: LayoutChangeEvent) => setBox(event.nativeEvent.layout)}
      >
        <TypedWebView
          ref={page}
          testID="selection-lab-page"
          originWhitelist={['*']}
          source={{ html: labPage(t('fontsScreen.sampleLatin')) }}
          onMessage={onMessage}
          {...selectionMenuProps(Platform.OS === 'ios' ? 'ios' : 'android')}
        />
        {position ? (
          <SelectionToolbar
            onColour={onColour}
            onNote={() => selection && note(`${t('reader.toolbar.note')} · «${selection.text}»`)}
            onCopy={onCopy}
            onLayout={(event) => setBar(event.nativeEvent.layout)}
            style={{
              position: 'absolute',
              top: position.top,
              left: position.left,
              direction: isLayoutRTL() ? 'rtl' : 'ltr',
            }}
          />
        ) : null}
      </View>
      <SectionHeader title={t('dev.selectionLog')} />
      <View className="mb-6 gap-1 rounded-2xl border border-line bg-surface p-3">
        {log.length === 0 ? (
          <AppText size={13} className="text-ink2">
            {t('dev.selectionNone')}
          </AppText>
        ) : (
          log.map((line, index) => (
            <AppText key={`${index}-${line}`} size={13} className="text-ink">
              {line}
            </AppText>
          ))
        )}
      </View>
    </Screen>
  );
}
