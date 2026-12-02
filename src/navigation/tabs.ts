import type { IconName } from '@/components/icons';

/** The five main tabs, in order (TabBar.dc.html, Rail.dc.html). `name` is the route file in app/(tabs)/. */
export const TABS = [
  { name: 'index', href: '/', icon: 'home', labelKey: 'tabs.home' },
  { name: 'library', href: '/library', icon: 'books', labelKey: 'tabs.books' },
  { name: 'tests', href: '/tests', icon: 'tests', labelKey: 'tabs.tests' },
  { name: 'resources', href: '/resources', icon: 'resources', labelKey: 'tabs.resources' },
  { name: 'profile', href: '/profile', icon: 'profile', labelKey: 'tabs.profile' },
] as const satisfies readonly { name: string; href: string; icon: IconName; labelKey: string }[];

export type TabName = (typeof TABS)[number]['name'];
