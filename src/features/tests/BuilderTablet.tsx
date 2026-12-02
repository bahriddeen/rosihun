import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import type { Topic } from '@/content/schema/tests';
import { useLayout } from '@/lib/layout';

import { BuilderSettings } from './BuilderSettings';
import { TopicPicker } from './TopicPicker';
import type { Builder } from './useBuilder';
import { VolumePicker } from './VolumePicker';

function Column({
  title,
  children,
  width,
  testID,
}: {
  title: string;
  children: React.ReactNode;
  width?: number;
  testID: string;
}) {
  return (
    <View
      testID={testID}
      className="border border-line bg-surface"
      style={{ width, flex: width ? undefined : 1, borderRadius: 20, padding: 16 }}
    >
      <AppText weight="semibold" size={12} className="text-ink2">
        {title}
      </AppText>
      <ScrollView style={{ marginTop: 4 }} contentContainerStyle={{ paddingBottom: 8 }}>
        {children}
      </ScrollView>
    </View>
  );
}

/** Tablet builder (Tab-Tests.dc.html): three columns on wide screens, two otherwise. */
export function BuilderTablet({
  topics,
  builder,
  isOpen,
}: {
  topics: readonly Topic[];
  builder: Builder;
  isOpen: (volume: number) => boolean;
}) {
  const { t } = useTranslation();
  const { wide } = useLayout();
  const { state } = builder;
  const volumes = (
    <VolumePicker
      topics={topics}
      selected={state.volumes}
      isOpen={isOpen}
      onToggle={builder.toggleVolume}
      layout={wide ? 'list' : 'row'}
    />
  );
  const topicPicker = (
    <TopicPicker
      topics={topics}
      volumes={state.volumes}
      topicIds={state.topicIds}
      onToggleTopic={builder.toggleTopic}
      onSelectAll={builder.selectAll}
      onClear={builder.clear}
    />
  );
  const settings = (
    <Column title={t('tests.stepSettings')} width={320} testID="builder-settings">
      <View style={{ marginTop: 8 }}>
        <BuilderSettings
          count={state.count}
          onCount={builder.setCount}
          onlyUnsolved={state.onlyUnsolved}
          onOnlyUnsolved={builder.setOnlyUnsolved}
          topicCount={state.topicIds.length}
          available={builder.available}
          startN={builder.startN}
          onStart={builder.start}
        />
      </View>
    </Column>
  );
  return (
    <View style={{ flex: 1, marginTop: 16 }}>
      <AppText size={14} className="text-ink2" style={{ marginBottom: 14 }}>
        {t('tests.builderIntro')}
      </AppText>
      <View className="flex-1 flex-row" style={{ gap: 16 }}>
        {wide ? (
          <>
            <Column title={t('tests.stepBooks')} width={280} testID="builder-volumes">
              {volumes}
            </Column>
            <Column title={t('tests.stepTopics')} testID="builder-topics">
              {topicPicker}
            </Column>
          </>
        ) : (
          <View testID="builder-volumes" className="flex-1">
            <Column title={t('tests.stepBooks')} testID="builder-topics">
              {volumes}
              <AppText weight="semibold" size={12} className="text-ink2" style={{ marginTop: 16 }}>
                {t('tests.stepTopics')}
              </AppText>
              {topicPicker}
            </Column>
          </View>
        )}
        {settings}
      </View>
    </View>
  );
}
