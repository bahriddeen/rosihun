import { readFileSync } from 'node:fs';
import vm from 'node:vm';

import type { Lang } from '../../../src/content/schema/common';

/**
 * Runs one of the client's HTML quiz apps (Zekat / Necaset / Oruç) in a Node sandbox, to read its data
 * and to compare our TypeScript ports of its generators with the original.
 *
 * Each app has two inline scripts: an engine (`var ZK = (function(){ … return {…}; })()`) that needs no
 * browser, and a UI script. The UI script is run without its last line (`setLang(LANG);`, which draws
 * the page), against an inert stand-in for the browser, so its top-level constants (such as the `REF`
 * reference tables) can be read. The source file itself is never changed.
 */

export type QuizApp = {
  /** The engine object (`ZK`) as the app defines it. */
  engine: Record<string, unknown>;
  /** The UI script's top-level constants that were asked for, as plain data. */
  ui: Record<string, unknown>;
  setLang(lang: Lang): void;
  setRng(rng: () => number): void;
  /** Calls an engine function by name; the result is returned as plain data. */
  call(name: string, ...args: unknown[]): unknown;
  /** Calls a function stored in an engine object, e.g. `callIn('GENS', 'nakit')`. */
  callIn(objectName: string, key: string, ...args: unknown[]): unknown;
};

/** Something that can be called, read, written and iterated without ever doing anything. */
function makeInert(): object {
  const inert: object = new Proxy(function inertFunction() {}, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => '';
      if (key === Symbol.iterator) return function* empty() {};
      if (key === 'then') return undefined;
      return inert;
    },
    apply: () => inert,
    construct: () => inert,
    set: () => true,
    has: () => false,
  });
  return inert;
}

/** Plain data in this realm (objects from the sandbox have the sandbox's prototypes). */
function toPlain(value: unknown): unknown {
  return value === undefined ? undefined : (JSON.parse(JSON.stringify(value)) as unknown);
}

const UI_START_CALL = /setLang\(LANG\);\s*$/;

/** The two inline scripts of a quiz app: the engine (`var ZK = (function(){ … })()`) and the UI script. */
export function readQuizAppScripts(path: string): { engine: string; ui: string } {
  const html = readFileSync(path, 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? '');
  const [engine, ui] = scripts;
  if (scripts.length !== 2 || engine === undefined || ui === undefined) {
    throw new Error(`${path}: expected 2 inline scripts (engine + UI), found ${scripts.length}`);
  }
  if (!/var ZK\s*=\s*\(function\s*\(\)/.test(engine)) {
    throw new Error(`${path}: the engine (var ZK) was not found`);
  }
  if (!UI_START_CALL.test(ui)) throw new Error(`${path}: the UI script no longer ends with setLang(LANG);`);
  return { engine, ui };
}

export function loadQuizApp(path: string, uiNames: readonly string[] = []): QuizApp {
  const { engine: engineSource, ui: uiSource } = readQuizAppScripts(path);

  const inert = makeInert();
  const context = vm.createContext({
    module: { exports: {} },
    document: inert,
    window: inert,
    navigator: inert,
    setTimeout: () => 0,
    clearTimeout: () => undefined,
    setInterval: () => 0,
    clearInterval: () => undefined,
    requestAnimationFrame: () => 0,
  });
  vm.runInContext(engineSource, context, { filename: `${path} (engine)` });
  const capture =
    uiNames.length > 0 ? `\n;globalThis.__rosihunUi = { ${uiNames.join(', ')} };` : '';
  vm.runInContext(uiSource.replace(UI_START_CALL, '') + capture, context, {
    filename: `${path} (UI)`,
  });

  const engine = (context as { ZK?: Record<string, unknown> }).ZK;
  if (engine === undefined) throw new Error(`${path}: the engine did not define ZK`);
  const ui = (toPlain((context as { __rosihunUi?: unknown }).__rosihunUi) ?? {}) as Record<
    string,
    unknown
  >;

  const fn = (owner: Record<string, unknown>, name: string, label: string) => {
    const value = owner[name];
    if (typeof value !== 'function') throw new Error(`${path}: ${label} is not a function`);
    return value as (...args: unknown[]) => unknown;
  };
  return {
    engine,
    ui,
    setLang: (lang) => fn(engine, 'setLang', 'ZK.setLang')(lang),
    setRng: (rng) => fn(engine, 'setRng', 'ZK.setRng')(rng),
    call: (name, ...args) => toPlain(fn(engine, name, `ZK.${name}`)(...args)),
    callIn: (objectName, key, ...args) => {
      const owner = engine[objectName];
      if (typeof owner !== 'object' || owner === null)
        throw new Error(`${path}: ZK.${objectName} is not an object`);
      return toPlain(fn(owner as Record<string, unknown>, key, `ZK.${objectName}.${key}`)(...args));
    },
  };
}
