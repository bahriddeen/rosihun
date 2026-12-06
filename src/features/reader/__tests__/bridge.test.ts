import { reportError } from '@/lib/reportError';

import { parsePageMessage, toPageScript } from '../bridge';

jest.mock('@/lib/reportError', () => ({ reportError: jest.fn() }));

beforeEach(() => jest.mocked(reportError).mockClear());

describe('parsePageMessage', () => {
  test('reads the messages the page sends', () => {
    expect(parsePageMessage('{"type":"ready"}')).toEqual({ type: 'ready' });
    const position = {
      type: 'position',
      chapterId: 'quduri-k01-1',
      paragraphId: 'quduri-k01-p0003',
      offset: 0.5,
      progress: 0.2,
      page: 2,
      pages: 9,
      visible: { first: 'quduri-k01-p0003', last: 'quduri-k01-p0005' },
    };
    expect(parsePageMessage(JSON.stringify(position))).toEqual(position);
    expect(parsePageMessage('{"type":"footnote","number":1,"html":"<p>x</p>"}')).toEqual({
      type: 'footnote',
      number: 1,
      html: '<p>x</p>',
    });
  });

  test('bad JSON, unknown types and wrong fields are dropped and reported', () => {
    expect(parsePageMessage('{not json')).toBeNull();
    expect(parsePageMessage('{"type":"launch"}')).toBeNull();
    expect(parsePageMessage('{"type":"loaded","chapterId":"x","pages":"many"}')).toBeNull();
    expect(reportError).toHaveBeenCalledTimes(3);
    expect(reportError).toHaveBeenCalledWith(expect.anything(), 'reader.message');
  });
});

describe('toPageScript', () => {
  test('calls the page and ends with true', () => {
    expect(toPageScript({ type: 'clearSelection' })).toBe(
      'window.rosihun&&window.rosihun.receive({"type":"clearSelection"});true;',
    );
  });

  test('escapes the line separators old web views reject inside strings', () => {
    const script = toPageScript({
      type: 'scrollTo',
      target: { paragraphId: 'a\u2028b\u2029', offset: 0 },
    });
    expect(script).not.toMatch(/[\u2028\u2029]/);
    expect(script).toContain('a\\u2028b\\u2029');
  });
});
