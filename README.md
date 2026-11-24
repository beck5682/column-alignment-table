# column-alignment-table

Renders rows of cells into text columns with configurable padding, justification, and separator characters.

```js
import { alignTable, formatRow, parseSpec } from 'column-alignment-table';

alignTable(
  [
    ['name', 'score'],
    ['ada', '10'],
    ['grace', '7'],
  ],
  { aligns: parseSpec('left,right'), separator: ' | ' },
);
// name  | score
// ada   |    10
// grace |     7

formatRow(['a', 'bb'], [3, 4], { align: 'center' });
// ' a  |  bb '
```

## Why this exists

Text tables are usually built by hand with `padEnd` and a guessed width, which
breaks as soon as a cell is wider than expected. This library computes the
column widths from the data, then renders every row through the same padding
routine so the separators line up. The trade-off is that a cell wider than its
column is truncated from the right rather than allowed to push the separator
out; that keeps the table rectangular at the cost of losing the tail of an
over-long cell.

## The awkward edge

Column widths come from the widest cell, so `minWidth` can only widen a column,
never narrow it. Truncation therefore only happens through `formatRow`, which
takes explicit widths and slices any cell that exceeds them. If you need to
force a narrow column in a full table, render the rows yourself with
`formatRow`.

Rows shorter than the widest row are padded with empty cells. An empty
`padding` string is treated as a single space rather than looping forever on a
zero-length fill unit.

## API

- `alignTable(rows, options?)` — render `rows` (arrays of cells) into a string.
  Options: `separator` (default `' | '`), `padding` (default `' '`),
  `align` (default `'left'`), `aligns` (per-column array), `minWidth`
  (default `0`).
- `formatRow(cells, widths, options?)` — render one row at explicit widths.
  Same options as `alignTable`, minus `minWidth`.
- `parseSpec(spec)` — split a comma-separated alignment spec such as
  `'left,right,center'` into an array suitable for `aligns`.
