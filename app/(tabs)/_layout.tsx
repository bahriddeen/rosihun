import { router } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger, useTabTrigger } from 'expo-router/ui';

import { Rail } from '@/components/Rail';
import { TabBar } from '@/components/TabBar';
import { usePremium } from '@/features/premium/usePremium';
import { useLayout } from '@/lib/layout';
import { TABS, type TabName } from '@/navigation/tabs';

/** The design's tab bar (phones) or side rail (tablets, phones on their side), drawn by us. */
function Navigation() {
  const { kind } = useLayout();
  const premium = usePremium();
  const { getTrigger, switchTab } = useTabTrigger({ name: 'index' });
  const active: TabName = TABS.find((tab) => getTrigger(tab.name)?.isFocused)?.name ?? 'index';
  const select = (tab: TabName) => switchTab(tab, {});
  if (kind === 'tablet') {
    return (
      <Rail
        active={active}
        onSelect={select}
        onPremium={premium ? undefined : () => router.push('/paywall')}
      />
    );
  }
  return <TabBar active={active} onSelect={select} />;
}

export default function TabsLayout() {
  const { kind } = useLayout();
  return (
    <Tabs style={{ flex: 1, flexDirection: kind === 'tablet' ? 'row' : 'column-reverse' }}>
      {/* The router learns the five tabs here; the visible bar is <Navigation />. */}
      <TabList style={{ display: 'none' }}>
        {TABS.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} />
        ))}
      </TabList>
      <Navigation />
      <TabSlot style={{ flex: 1 }} />
    </Tabs>
  );
}
