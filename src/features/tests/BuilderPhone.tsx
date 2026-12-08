import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FilterChip } from '@/components/Chip';
import { Sheet } from '@/components/Sheet';
import type { Topic } from '@/content/schema/tests';

import { CountPicker, ModeSettings, StartButton, Summary } from './BuilderSettings';
import { TopicPicker } from './TopicPicker';
import type { Builder } from './useBuilder';
import { VolumePicker } from './VolumePicker';

function Step({ children }: { children: string }) {
  return (
    <AppText weight="semibold" size={12} className="text-ink2">
      {children}
    </AppText>
  );
}

/** The phone builder's scrolling part (TestBuilder.dc.html): volumes and topics. */
export function BuilderPhoneBody({
  topics,
  builder,
  isOpen,
}: {
  topics: readonly Topic[];
  builder: Builder;
  isOpen: (volume: number) => boolean;
}) {
  const { t } = useTranslation();
  const { state } = builder;
  return (
    <View style={{ paddingBottom: 16 }}>
      <View style={{ marginTop: 14 }}>
        <Step>{t('tests.stepBooks')}</Step>
      </View>
      <VolumePicker
        topics={topics}
        selected={state.volumes}
        isOpen={isOpen}
        onToggle={builder.toggleVolume}
        layout="row"
      />
      <View className="flex-row items-center justify-between" style={{ marginTop: 16 }}>
        <Step>{t('tests.stepTopics')}</Step>
        <FilterChip
          label={t('tests.onlyUnsolved')}
          selected={state.onlyUnsolved}
          onPress={() => builder.setOnlyUnsolved(!state.onlyUnsolved)}
          icon={state.onlyUnsolved ? 'check' : undefined}
        />
      </View>
      <TopicPicker
        topics={topics}
        volumes={state.volumes}
        topicIds={state.topicIds}
        onToggleTopic={builder.toggleTopic}
        onSelectAll={builder.selectAll}
        onClear={builder.clear}
        solved={builder.solved}
        onlyUnsolved={state.onlyUnsolved}
      />
    </View>
  );
}

/** The phone builder's fixed bottom panel: summary, count, mode and Start. */
export function BuilderPhoneFooter({ builder }: { builder: Builder }) {
  const { t } = useTranslation();
  const [modes, setModes] = useState(false);
  return (
    <View
      className="border-t border-line bg-surface"
      style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 }}
    >
      <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
        <View className="flex-1">
          <Summary topicCount={builder.state.topicIds.length} available={builder.available} />
        </View>
        <CountPicker value={builder.state.count} onChange={builder.setCount} fit compact />
      </View>
      <View className="flex-row" style={{ gap: 8, marginTop: 10 }}>
        <Button
          label={builder.state.mode === 'exam' ? t('tests.exam') : t('tests.practice')}
          onPress={() => setModes(true)}
          variant="secondary"
          size="bar"
          icon={builder.state.mode === 'exam' ? 'clock' : 'book-closed'}
          menu
        />
        <View className="flex-1">
          <StartButton builder={builder} size="bar" />
        </View>
      </View>
      <Sheet visible={modes} onClose={() => setModes(false)} title={t('tests.mode')}>
        <ModeSettings builder={builder} />
      </Sheet>
    </View>
  );
}
