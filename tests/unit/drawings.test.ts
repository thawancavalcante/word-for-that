import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

/** What each attribute may hold. A value never has quotes, = < > & \ or :, and a link only to a shape in the same drawing. */
const NUMBER = '-?[0-9.]+', COLOR = 'none|#[0-9a-f]{3,6}|rgb\\([0-9 ./]+\\)', WORD = '[a-z]+';
const ATTRIBUTES = {
  viewBox: '[0-9. -]+', d: '[MLHVCSQTAZmlhvcsqtaz0-9. ,-]+', transform: '(?:(?:rotate|translate|scale)\\([0-9. ,-]+\\) ?)+',
  x: NUMBER, y: NUMBER, width: NUMBER, height: NUMBER, cx: NUMBER, cy: NUMBER, r: NUMBER, rx: NUMBER, ry: NUMBER,
  fill: COLOR, stroke: COLOR, 'stroke-width': NUMBER, 'stroke-dasharray': '[0-9. ,]+', 'stroke-linecap': WORD, 'stroke-linejoin': WORD,
  'text-anchor': WORD, class: 'mono', id: 'h[0-9]+', 'clip-path': 'url\\(#h[0-9]+\\)',
};
const attributes = `(?: +(?:${Object.entries(ATTRIBUTES).map(([name, value]) => `${name}="(?:${value})"`).join('|')}))*`;
const START = new RegExp(`<svg(?: xmlns="http://www\\.w3\\.org/2000/svg")?${attributes}>`, 'y');
const PART = new RegExp(`<(?:g|path|rect|circle|ellipse|text|clipPath)${attributes} */?>|</(?:g|path|rect|circle|ellipse|text|clipPath)>|[A-Za-z0-9 $().,!?\\n\\t-]+`, 'y');

/**
 * The first thing in a drawing that is not allowed, or nothing. A drawing goes into the page as it is, so a script in it would run.
 * The whole file has to fit, from <svg> to </svg>: what this check does not know, it refuses.
 */
export function problem(svg: string) {
  const odd = svg.match(/[^\x20-\x7e\t\n]/)?.[0]; // such as a space that is a space here and not in HTML
  if (odd) return `the character U+${odd.charCodeAt(0).toString(16).padStart(4, '0')}`;
  let at = 0, rule = START;
  do {
    rule.lastIndex = at;
    const part = rule.exec(svg)?.[0];
    if (!part) return `at ${at}: ${svg.slice(at, at + 60) || 'the end, without </svg>'}`;
    at += part.length;
    rule = PART;
  } while (!['</svg>', '</svg>\n'].includes(svg.slice(at)));
}

test.each(globSync('src/drawings/*'))('%s has only what a drawing needs', (path) => {
  expect(path).toMatch(/\.svg$/);
  expect(problem(readFileSync(path, 'utf8'))).toBeUndefined();
});

test('a plain drawing passes, so the ones below are refused for what they add', () => {
  expect(problem('<svg><g id="h0"><rect fill="#fff" clip-path="url(#h0)"/></g><text>Saved</text></svg>\n')).toBeUndefined();
});

const LATE = (space: string) => `<g${space}id="x tabindex=0 autofocus onfocus=alert(1) y"></g>`;
test.each([
  '<svg><script>alert(1)</script></svg>',
  '<svg onload="alert(1)"></svg>',
  '<svg onload=alert(1)></svg>',
  "<svg><path d='M0 0' onclick='x'/></svg>",
  '<svg><a href="javascript:alert(1)"></a></svg>',
  '<svg><rect fill="url(https://example.com/x)"/></svg>',
  '<svg><foreignObject></foreignObject></svg>',
  '<svg><!-- --><image href="x"/></svg>',
  '<svg><rect fill="URL(//example.com/x)"/></svg>',
  '<svg><rect fill="u&#114;l(//example.com/x)"/></svg>',
  '<svg><rect fill="\\75rl(//example.com/x)"/></svg>',
  '<svg><text>&lt;</text></svg>',
  // JavaScript calls these three a space and HTML does not, so a browser reads other attributes than a check with \s.
  ...['\u00A0', '\u000B', '\uFEFF'].flatMap((space) => [`<svg></svg>${LATE(space)}`, `<svg>${LATE(space)}</svg>`]),
  '<svg><g id="x tabindex=0 autofocus onfocus=alert(1) y"></g></svg>',
  '<svg></svg><g></g>',
  '<svg></svg>text',
  '<svg></svg><svg></svg>',
  '<svg></svg>\n\n',
  '<svg/><g></g></svg>',
  '<svg><svg></svg></svg>',
  '<svg><G></G></svg>',
  '<SVG></SVG>',
  '<svg><g id="results"></g></svg>', // the name of a part of the page
  '<svg>',
  'text<svg></svg>',
  '',
])('refuses %j', (svg) => expect(problem(svg)).toBeTypeOf('string'));
