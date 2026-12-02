import { Screen } from './Screen';
import { ScreenHeader } from './ScreenHeader';
import { StateView } from './StateView';

export type SoonScreenProps = {
  title?: string;
  /** A main tab: large title, no back button. */
  tab?: boolean;
};

/** A screen that is not built yet: its title and the "coming soon" state. Replaced task by task. */
export function SoonScreen({ title, tab = false }: SoonScreenProps) {
  return (
    <Screen scroll={false}>
      <ScreenHeader title={title ?? ''} large={tab} back={!tab} />
      <StateView kind="soon" />
    </Screen>
  );
}
