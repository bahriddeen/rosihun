import {
  askPermission,
  formatTime,
  notificationsAllowed,
  REMINDER_CHANNEL,
  REMINDER_TIMES,
  type ReminderDeps,
  syncReminder,
} from '../reminder';

const text = { title: 'Rosihun', body: 'Bugungi darsingizni unutmang', channel: 'Kunlik eslatma' };

/** The phone's notification calls, recorded; `scheduled` is what the phone would show. */
function fakePhone(
  permission = { granted: false, canAskAgain: true },
  answer = true,
  muted = false,
) {
  const calls: string[] = [];
  const scheduled: { hour: number; minute: number; title: string; body: string }[] = [];
  const deps: ReminderDeps = {
    cancelAll: async () => {
      calls.push('cancelAll');
      scheduled.length = 0;
    },
    setChannel: async (id, name) => {
      calls.push(`channel ${id} ${name}`);
    },
    schedule: async (time, content) => {
      calls.push('schedule');
      scheduled.push({ ...time, title: content.title, body: content.body });
    },
    getPermission: async () => {
      calls.push('getPermission');
      return permission;
    },
    requestPermission: async () => {
      calls.push('requestPermission');
      return { granted: answer };
    },
    channelMuted: async () => muted,
  };
  return { deps, calls, scheduled };
}

describe('reminder times', () => {
  test('every hour from 05:00 to 23:00', () => {
    expect(REMINDER_TIMES.map(formatTime)).toEqual(
      Array.from({ length: 19 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`),
    );
    expect(formatTime({ hour: 7, minute: 5 })).toBe('07:05');
  });
});

describe('syncReminder', () => {
  test('no reminder: everything is cancelled and nothing scheduled', async () => {
    const phone = fakePhone();
    await syncReminder(null, text, phone.deps);
    expect(phone.calls).toEqual(['cancelAll']);
    expect(phone.scheduled).toEqual([]);
  });

  test('20:00: one daily notification in the given language, on its own channel', async () => {
    const phone = fakePhone();
    await syncReminder({ hour: 20, minute: 0 }, text, phone.deps);
    expect(phone.calls).toEqual([
      'cancelAll',
      `channel ${REMINDER_CHANNEL} Kunlik eslatma`,
      'schedule',
    ]);
    expect(phone.scheduled).toEqual([
      { hour: 20, minute: 0, title: 'Rosihun', body: 'Bugungi darsingizni unutmang' },
    ]);
  });

  test('run again (a new time or language): still exactly one', async () => {
    const phone = fakePhone();
    await syncReminder({ hour: 20, minute: 0 }, text, phone.deps);
    await syncReminder(
      { hour: 7, minute: 0 },
      { ...text, body: 'Bugünkü dersini unutma' },
      phone.deps,
    );
    expect(phone.scheduled).toEqual([
      { hour: 7, minute: 0, title: 'Rosihun', body: 'Bugünkü dersini unutma' },
    ]);
  });

  test('two syncs started together (start-up and a language change) leave exactly one', async () => {
    const phone = fakePhone();
    const schedule = phone.deps.schedule;
    phone.deps.schedule = async (time, content) => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      await schedule(time, content);
    };
    await Promise.all([
      syncReminder({ hour: 20, minute: 0 }, text, phone.deps),
      syncReminder({ hour: 7, minute: 0 }, text, phone.deps),
    ]);
    expect(phone.scheduled.map((s) => s.hour)).toEqual([7]);
  });

  test('a failed sync doesn’t stop the next one', async () => {
    const phone = fakePhone();
    const failing = { ...phone.deps, cancelAll: () => Promise.reject(new Error('busy')) };
    await expect(syncReminder({ hour: 20, minute: 0 }, text, failing)).rejects.toThrow('busy');
    await syncReminder({ hour: 7, minute: 0 }, text, phone.deps);
    expect(phone.scheduled.map((s) => s.hour)).toEqual([7]);
  });
});

describe('notificationsAllowed', () => {
  test('allowed, blocked, and allowed with only the reminder’s channel muted (Android)', async () => {
    expect(await notificationsAllowed(fakePhone({ granted: true, canAskAgain: true }).deps)).toBe(
      true,
    );
    expect(await notificationsAllowed(fakePhone({ granted: false, canAskAgain: false }).deps)).toBe(
      false,
    );
    const muted = fakePhone({ granted: true, canAskAgain: true }, true, true);
    expect(await notificationsAllowed(muted.deps)).toBe(false);
  });

  test('a muted channel also makes picking a time say "blocked"', async () => {
    const muted = fakePhone({ granted: true, canAskAgain: true }, true, true);
    expect(await askPermission(muted.deps)).toBe('denied');
  });
});

describe('askPermission', () => {
  test('already allowed: no question', async () => {
    const phone = fakePhone({ granted: true, canAskAgain: true });
    expect(await askPermission(phone.deps)).toBe('granted');
    expect(phone.calls).toEqual(['getPermission']);
  });

  test('not decided yet: asks once, and follows the answer', async () => {
    const yes = fakePhone({ granted: false, canAskAgain: true }, true);
    expect(await askPermission(yes.deps)).toBe('granted');
    expect(yes.calls).toEqual(['getPermission', 'requestPermission']);
    const no = fakePhone({ granted: false, canAskAgain: true }, false);
    expect(await askPermission(no.deps)).toBe('denied');
  });

  test('blocked in the phone’s settings: denied without asking', async () => {
    const phone = fakePhone({ granted: false, canAskAgain: false });
    expect(await askPermission(phone.deps)).toBe('denied');
    expect(phone.calls).toEqual(['getPermission']);
  });
});
