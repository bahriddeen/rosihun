import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test-utils/render';

import { SizeStepper } from '../SizeStepper';

test('tells screen readers the size step, and swipes change it', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<SizeStepper size={2} onChange={onChange} />);
  const stepper = screen.getByRole('adjustable', { name: 'Matn ölçami' });
  expect(stepper.props.accessibilityValue).toMatchObject({ text: '3 / 6' });
  await fireEvent(stepper, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(onChange).toHaveBeenLastCalledWith(3);
  await fireEvent(stepper, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(onChange).toHaveBeenLastCalledWith(1);
});
