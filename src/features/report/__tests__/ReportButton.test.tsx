import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';

import type { PracticeQuestion } from '@/features/practice/practice';
import { expectEveryPressableLabelled } from '@/test-utils/a11y';
import { fixtureContentDb } from '@/test-utils/fixtureDb';
import { renderWithProviders } from '@/test-utils/render';

import { ReportButton } from '../ReportButton';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const db = fixtureContentDb();
afterAll(() => db.close());

const question: PracticeQuestion = {
  id: 'qd-0001',
  source: 'quduri',
  topic: { id: 'quduri-k01', label: 'Tahorat kitobi', icon: null },
  text: [{ text: 'Savol matni' }],
  options: [[{ text: 'a' }], [{ text: 'b' }], [{ text: 'c' }], [{ text: 'd' }]],
  answer: 2,
  explanation: null,
  passage: null,
  commentary: null,
};

describe('ReportButton', () => {
  test('without a mail app (or an address) the text is shown with Copy', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    await renderWithProviders(<ReportButton question={question} chosen={1} hideAnswer={false} />, {
      db,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Xato haqida xabar beriş' }));
    expect(await screen.findByText(/qd-0001/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Nusxa oliş' }));
    await waitFor(() =>
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith(expect.stringContaining('1-jild')),
    );
    expectEveryPressableLabelled(screen);
  });
});
