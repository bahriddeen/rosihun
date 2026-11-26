import { APP_VARIANTS } from '../../app.config';
import eas from '../../eas.json';

type BuildProfile = {
  extends?: string;
  channel?: string;
  environment?: string;
  developmentClient?: boolean;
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

  test('app version numbers are managed by EAS', () => {
    expect(eas.cli.appVersionSource).toBe('remote');
  });
});
