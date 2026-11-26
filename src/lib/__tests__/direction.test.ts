import { applyDirection, needsDirectionChange, type DirectionDeps } from '../direction';

/** A fake device whose layout direction we control, and an in-memory guard. */
function fakeDevice(options: { rtl: boolean; directionSticks: boolean }) {
  let rtl = options.rtl;
  let lastReloadFor: string | undefined;
  const reloads: number[] = [];
  const deps: DirectionDeps = {
    isRTL: () => rtl,
    setRTL: (value) => {
      if (options.directionSticks) {
        rtl = value;
      }
    },
    reload: () => {
      reloads.push(Date.now());
    },
    getLastReloadFor: () => lastReloadFor,
    setLastReloadFor: (language) => {
      lastReloadFor = language ?? undefined;
    },
  };
  return { deps, reloads };
}

describe('needsDirectionChange', () => {
  test('Arabic needs right-to-left, the others left-to-right', () => {
    expect(needsDirectionChange(false, 'ar')).toBe(true);
    expect(needsDirectionChange(true, 'ar')).toBe(false);
    expect(needsDirectionChange(true, 'uz')).toBe(true);
    expect(needsDirectionChange(false, 'tr')).toBe(false);
  });
});

describe('applyDirection', () => {
  test('does nothing when the direction is already right', async () => {
    const { deps, reloads } = fakeDevice({ rtl: false, directionSticks: true });
    await expect(applyDirection('uz', deps)).resolves.toBe('unchanged');
    expect(reloads).toHaveLength(0);
  });

  test('switches direction and restarts once when the language needs it', async () => {
    const { deps, reloads } = fakeDevice({ rtl: false, directionSticks: true });
    await expect(applyDirection('ar', deps)).resolves.toBe('reloading');
    expect(reloads).toHaveLength(1);
    // After the restart the direction is right, so the next start does nothing.
    await expect(applyDirection('ar', deps)).resolves.toBe('unchanged');
    expect(reloads).toHaveLength(1);
  });

  test('does not reload twice for the same language', async () => {
    const { deps, reloads } = fakeDevice({ rtl: false, directionSticks: false });
    await expect(applyDirection('ar', deps)).resolves.toBe('reloading');
    await expect(applyDirection('ar', deps)).resolves.toBe('gave-up');
    await expect(applyDirection('ar', deps)).resolves.toBe('gave-up');
    expect(reloads).toHaveLength(1);
  });
});
