import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { APP_VARIANTS } from '../../app.config';
import eas from '../../eas.json';

type BuildProfile = {
  extends?: string;
  channel?: string;
  environment?: string;
  developmentClient?: boolean;
  node?: string;
  env?: Record<string, string>;
  ios?: { simulator?: boolean };
};

const profiles = eas.build as Record<string, BuildProfile>;

/** A profile's settings after following `extends`, the way EAS resolves them. */
function resolved(name: string): BuildProfile {
  const profile = profiles[name];
  if (!profile) {
    throw new Error(`No build profile "${name}"`);
  }
  const parent = profile.extends ? resolved(profile.extends) : {};
  return { ...parent, ...profile, env: { ...parent.env, ...profile.env } };
}

describe('eas.json build profiles', () => {
  test('each store variant has a build profile with its own update channel', () => {
    for (const variant of APP_VARIANTS) {
      const profile = resolved(variant);
      expect(profile.env?.APP_VARIANT).toBe(variant);
      expect(profile.channel).toBe(variant);
      expect(profile.environment).toBe(variant);
    }
  });

  test('every profile sets a valid APP_VARIANT', () => {
    for (const name of Object.keys(profiles)) {
      expect(APP_VARIANTS).toContain(resolved(name).env?.APP_VARIANT);
    }
  });

  test('development builds include the dev client; the simulator profile builds for the simulator', () => {
    expect(resolved('development').developmentClient).toBe(true);
    expect(resolved('development-simulator').developmentClient).toBe(true);
    expect(resolved('development-simulator').ios?.simulator).toBe(true);
  });

  // The content database is built on EAS with Node's built-in SQLite (npm run content:db), so every
  // build uses the same Node as CI and local work instead of whatever the build image ships with.
  test('every profile pins the Node version', () => {
    for (const name of Object.keys(profiles)) {
      expect(resolved(name).node).toMatch(/^24\.\d+\.\d+$/);
    }
  });

  test('app version numbers are managed by EAS', () => {
    expect(eas.cli.appVersionSource).toBe('remote');
  });
});

describe('.easignore', () => {
  // `resources/` (meant for the client's folder) also left out src/features/resources, so the preview
  // build could not find the Resources tab (6 Dec 2026). Development builds load the code from the
  // computer, so only release builds noticed.
  const lines = readFileSync(join(__dirname, '../../.easignore'), 'utf8')
    .split('\n')
    .map((line) => line.trim());

  test.each(['resources', 'design', 'docs'])(
    'leaves out only the top-level %s folder, not app code with the same name',
    (folder) => {
      expect(lines).toContain(`/${folder}/`);
      expect(lines).not.toContain(`${folder}/`);
    },
  );
});
