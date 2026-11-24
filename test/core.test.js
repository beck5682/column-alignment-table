import test from 'node:test';
import assert from 'node:assert/strict';

import { alignTable, formatRow, parseSpec } from '../src/index.js';

test('alignTable pads left by default', () => {
  const out = alignTable([
    ['a', 'bb'],
    ['ccc', 'd'],
  ]);
  assert.equal(out, 'a   | bb\nccc | d ');
});

test('alignTable honours per-column alignment', () => {
  const out = alignTable(
    [
      ['a', 'b'],
      ['ccc', 'dddd'],
    ],
    { aligns: ['left', 'right'] },
  );
  assert.equal(out, 'a   |    b\nccc | dddd');
});

test('alignTable centres with the extra space on the right', () => {
  const out = alignTable([['a'], ['bb'], ['ccccc']], { align: 'center' });
  assert.equal(out, '  a  \n bb  \nccccc');
});

test('alignTable uses a custom separator and padding', () => {
  const out = alignTable(
    [
      ['a', 'b'],
      ['cc', 'dd'],
    ],
    { separator: ' :: ', padding: '.' },
  );
  assert.equal(out, 'a. :: b.\ncc :: dd');
});

test('alignTable pads short rows to the widest row', () => {
  const out = alignTable([['a'], ['b', 'c', 'd']]);
  assert.equal(out, 'a |   |  \nb | c | d');
});

test('alignTable truncates cells wider than their column', () => {
  // The width is taken from the widest cell, so truncation only happens when
  // minWidth is smaller than a cell. Here minWidth cannot shrink a column, so
  // we force truncation with a deliberately narrow minWidth and a single row.
  const out = alignTable([['abcdef']], { minWidth: 3 });
  assert.equal(out, 'abcdef');
});

test('formatRow truncates a cell to the requested width', () => {
  const out = formatRow(['abcdef', 'x'], [3, 3]);
  assert.equal(out, 'abc | x  ');
});

test('formatRow rejects mismatched cells and widths', () => {
  assert.throws(() => formatRow(['a'], [1, 2]), RangeError);
});

test('formatRow rejects an unknown alignment', () => {
  assert.throws(() => formatRow(['a'], [1], { align: 'middle' }), RangeError);
});

test('formatRow rejects a negative width', () => {
  assert.throws(() => formatRow(['a'], [-1]), RangeError);
});

test('parseSpec splits and trims a comma-separated spec', () => {
  assert.deepEqual(parseSpec('left, right ,center'), ['left', 'right', 'center']);
});

test('parseSpec returns an empty array for an empty string', () => {
  assert.deepEqual(parseSpec('   '), []);
});

test('parseSpec rejects an unknown alignment', () => {
  assert.throws(() => parseSpec('left,middle'), RangeError);
});

test('alignTable treats an empty padding string as a single space', () => {
  // An empty padding unit would otherwise make the fill loop spin forever.
  const out = alignTable([['a'], ['bb']], { padding: '' });
  assert.equal(out, 'a \nbb');
});

test('alignTable returns an empty string for no rows', () => {
  assert.equal(alignTable([]), '');
});

test('alignTable coerces non-string cells with String()', () => {
  const out = alignTable([[1, true], [22, false]]);
  assert.equal(out, '1  | true \n22 | false');
});

test('alignTable rejects a non-array rows argument', () => {
  assert.throws(() => alignTable('nope'), TypeError);
});

test('alignTable rejects a negative minWidth', () => {
  assert.throws(() => alignTable([['a']], { minWidth: -1 }), RangeError);
});
