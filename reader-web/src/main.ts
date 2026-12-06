import type { AppToPage, PageToApp } from '../../src/features/reader/bridge';
import { createReader } from './reader';

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage(data: string): void };
    rosihun?: { receive(message: AppToPage): void };
  }
}

const post = (message: PageToApp) =>
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));

window.addEventListener('error', (event) =>
  post({ type: 'error', message: String(event.message) }),
);
window.rosihun = createReader(window, post);
