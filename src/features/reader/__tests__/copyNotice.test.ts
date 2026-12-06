import { systemShowsCopyNotice } from '../copyNotice';

test('Android 13 (API 33) and later show their own notice when an app copies', () => {
  expect(systemShowsCopyNotice('android', 33)).toBe(true);
  expect(systemShowsCopyNotice('android', 36)).toBe(true);
});

test('older Android and iOS show nothing, so the reader says "Copied" itself', () => {
  expect(systemShowsCopyNotice('android', 32)).toBe(false);
  expect(systemShowsCopyNotice('ios', '18.0')).toBe(false);
});
