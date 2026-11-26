// Jest stand-in for @sentry/react-native: tests must never send reports, and the real SDK
// starts timers at import time that keep Jest from exiting.
export const init = jest.fn();
export const captureException = jest.fn();
export const wrap = <T>(component: T): T => component;
