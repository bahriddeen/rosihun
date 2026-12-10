import * as Linking from 'expo-linking';

import { useUiLanguage } from '@/components/AppText';
import { getAboutHtml } from '@/content/queries';
import { useContentQuery } from '@/content/useContentQuery';
import { reportError } from '@/lib/reportError';

import { aboutParts, htmlToBlocks } from './htmlBlocks';

/** The About page of the UI language, in parts; null when the content has none. */
export function useAbout() {
  const language = useUiLanguage();
  return useContentQuery(`about:${language}`, async (db) => {
    const html = await getAboutHtml(db, language);
    return html === null ? null : aboutParts(htmlToBlocks(html));
  });
}

export const mailtoUrl = (email: string, subject?: string): string =>
  subject ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : `mailto:${email}`;

/** The public privacy policy page (Google Sites, made by the owner; text in docs/play/privacy-policy.md). */
export const PRIVACY_POLICY_URL = 'https://sites.google.com/view/rosihun';

export const instagramUrl = (handle: string): string => `https://instagram.com/${handle}`;

/** Opens the mail app or the browser; a failure (no mail app) is reported, the screen stays. */
export function openLink(url: string): void {
  Linking.openURL(url).catch((error: unknown) => reportError(error, 'about.link'));
}
