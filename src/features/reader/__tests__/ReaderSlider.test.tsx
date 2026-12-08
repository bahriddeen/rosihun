import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';
import { READER_THEMES } from '@/theme/reader';

import { ReaderSlider } from '../ReaderSlider';

async function renderSlider(language: 'uz' | 'ar' = 'uz') {
  const onSeek = jest.fn();
  await renderWithProviders(
    <ReaderSlider
      progress={0.25}
      page={2}
      pages={4}
      onSeek={onSeek}
      colors={READER_THEMES.light}
    />,
    { language },
  );
  const slider = screen.getByRole('adjustable');
  return { onSeek, slider };
}

const layout = { nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 32 } } };
const at = (locationX: number) => ({ nativeEvent: { locationX } });

describe('ReaderSlider', () => {
  test('tells screen readers the page', async () => {
    const { slider } = await renderSlider();
    expect(slider.props.accessibilityValue).toMatchObject({ text: '2-bet / 4' });
  });

  test('dragging to the middle seeks to half the chapter', async () => {
    const { onSeek, slider } = await renderSlider();
    await fireEvent(slider, 'layout', layout);
    await fireEvent(slider, 'responderGrant', at(20));
    await fireEvent(slider, 'responderMove', at(100));
    await fireEvent(slider, 'responderRelease', at(100));
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(0.5);
  });

  test('the touch always lands on the slider, never on its handle or track', async () => {
    // React Native measures locationX from the view under the finger: dragging the 16 pt handle read
    // as 0–16 pt, so the handle jumped to the start of the chapter.
    const { slider } = await renderSlider();
    expect(slider.props.pointerEvents).toBe('box-only');
  });

  test('a tap outside the track is kept within the chapter', async () => {
    const { onSeek, slider } = await renderSlider();
    await fireEvent(slider, 'layout', layout);
    await fireEvent(slider, 'responderGrant', at(260));
    await fireEvent(slider, 'responderRelease', at(260));
    expect(onSeek).toHaveBeenCalledWith(1);
  });

  test('screen-reader swipes move one page', async () => {
    const { onSeek, slider } = await renderSlider();
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(onSeek).toHaveBeenLastCalledWith(2 / 3);
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(onSeek).toHaveBeenLastCalledWith(0);
  });

  test('mirrors in Arabic UI: it fills from the right', async () => {
    const { onSeek, slider } = await renderSlider('ar');
    await fireEvent(slider, 'layout', layout);
    await fireEvent(slider, 'responderGrant', at(150));
    await fireEvent(slider, 'responderRelease', at(150));
    expect(onSeek).toHaveBeenCalledWith(0.25);
  });
});
