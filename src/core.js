/**
 * Column alignment table.
 *
 * Renders rows of cells into fixed-width columns with configurable padding,
 * justification, and separator characters. The implementation is deliberately
 * small: it computes a width per column from the widest cell, then pads or
 * truncates each cell to that width.
 *
 * Design decision: cells are truncated from the RIGHT when they exceed the
 * column width. This means a cell wider than its column loses the tail, which
 * is the behaviour that keeps the table rectangular and keeps the separator
 * columns aligned. The alternative (letting a wide cell push the separator
 * out) makes the output ragged, so it was rejected.
 */

/**
 * @typedef {'left' | 'right' | 'center'} Align
 */

/**
 * @typedef {Object} TableOptions
 * @property {string} [separator=' | '] Text placed between columns.
 * @property {string} [padding=' '] Text used to pad short cells.
 * @property {Align} [align='left'] Default justification for every column.
 * @property {Align[]} [aligns] Per-column justification; overrides `align`.
 * @property {number} [minWidth=0] Minimum width for every column.
 */

const VALID_ALIGNS = new Set(['left', 'right', 'center']);

/**
 * Parse a comma-separated alignment spec into an array of Align values.
 *
 * Why this exists: callers often want to describe alignment in a config file
 * or CLI flag as a single string. `parseSpec('left,right,center')` returns the
 * array form accepted by `alignTable`'s `aligns` option.
 *
 * @param {string} spec
 * @returns {Align[]}
 */
export function parseSpec(spec) {
  if (typeof spec !== 'string') {
    throw new TypeError('spec must be a string');
  }
  if (spec.trim() === '') {
    return [];
  }
  return spec.split(',').map((part) => {
    const value = part.trim();
    if (!VALID_ALIGNS.has(value)) {
      throw new RangeError(`unknown alignment: ${value}`);
    }
    return /** @type {Align} */ (value);
  });
}

/**
 * Format a single row of cells at the supplied widths.
 *
 * This is the low-level primitive. It does not compute widths; it assumes the
 * caller already knows them. `alignTable` uses it internally, and it is
 * exported because callers who need to render one row at a time (for example
 * while streaming) should not have to re-implement the padding rules.
 *
 * @param {string[]} cells
 * @param {number[]} widths
 * @param {TableOptions} [options]
 * @returns {string}
 */
export function formatRow(cells, widths, options = {}) {
  if (!Array.isArray(cells) || !Array.isArray(widths)) {
    throw new TypeError('cells and widths must be arrays');
  }
  if (cells.length !== widths.length) {
    throw new RangeError('cells and widths must have the same length');
  }

  const separator = options.separator === undefined ? ' | ' : String(options.separator);
  const padding = options.padding === undefined ? ' ' : String(options.padding);
  const defaultAlign = options.align === undefined ? 'left' : options.align;
  const aligns = options.aligns === undefined ? [] : options.aligns;

  if (!VALID_ALIGNS.has(defaultAlign)) {
    throw new RangeError(`unknown alignment: ${defaultAlign}`);
  }

  const rendered = cells.map((cell, index) => {
    const width = widths[index];
    if (!Number.isInteger(width) || width < 0) {
      throw new RangeError(`width at index ${index} must be a non-negative integer`);
    }
    const align = aligns[index] === undefined ? defaultAlign : aligns[index];
    if (!VALID_ALIGNS.has(align)) {
      throw new RangeError(`unknown alignment at index ${index}: ${align}`);
    }
    return padCell(String(cell), width, align, padding);
  });

  return rendered.join(separator);
}

/**
 * Pad or truncate a single cell to exactly `width` display characters.
 *
 * Truncation takes from the right so that the column stays rectangular. When
 * the padding string is longer than one character it is repeated and then
 * sliced, which keeps the fill pattern stable regardless of the gap size.
 *
 * @param {string} text
 * @param {number} width
 * @param {Align} align
 * @param {string} padding
 * @returns {string}
 */
function padCell(text, width, align, padding) {
  if (text.length > width) {
    return text.slice(0, width);
  }
  const gap = width - text.length;
  if (gap === 0) {
    return text;
  }
  const fill = repeatTo(padding, gap);
  if (align === 'left') {
    return text + fill;
  }
  if (align === 'right') {
    return fill + text;
  }
  // center: put the larger half on the right when the gap is odd.
  const left = Math.floor(gap / 2);
  const right = gap - left;
  return repeatTo(padding, left) + text + repeatTo(padding, right);
}

/**
 * Repeat `unit` until it is at least `length` characters, then slice.
 *
 * A zero-length unit would loop forever, so an empty padding string is
 * treated as a single space. This keeps `padding: ''` from hanging.
 *
 * @param {string} unit
 * @param {number} length
 * @returns {string}
 */
function repeatTo(unit, length) {
  if (length <= 0) {
    return '';
  }
  const seed = unit.length === 0 ? ' ' : unit;
  let out = '';
  while (out.length < length) {
    out += seed;
  }
  return out.slice(0, length);
}

/**
 * Render a table of rows into aligned text.
 *
 * Rows are arrays of cells. The number of columns is taken from the longest
 * row; shorter rows are padded with empty cells so the table stays
 * rectangular. Column widths are the widest cell in that column, raised to
 * `minWidth` when supplied.
 *
 * @param {Array<Array<unknown>>} rows
 * @param {TableOptions} [options]
 * @returns {string}
 */
export function alignTable(rows, options = {}) {
  if (!Array.isArray(rows)) {
    throw new TypeError('rows must be an array');
  }

  const minWidth = options.minWidth === undefined ? 0 : options.minWidth;
  if (!Number.isInteger(minWidth) || minWidth < 0) {
    throw new RangeError('minWidth must be a non-negative integer');
  }

  const cells = rows.map((row) => {
    if (!Array.isArray(row)) {
      throw new TypeError('each row must be an array');
    }
    return row.map((cell) => String(cell));
  });

  const columnCount = cells.reduce((max, row) => Math.max(max, row.length), 0);

  const widths = new Array(columnCount).fill(minWidth);
  for (const row of cells) {
    for (let i = 0; i < columnCount; i += 1) {
      const cell = row[i] === undefined ? '' : row[i];
      if (cell.length > widths[i]) {
        widths[i] = cell.length;
      }
    }
  }

  const lines = cells.map((row) => {
    const padded = new Array(columnCount);
    for (let i = 0; i < columnCount; i += 1) {
      padded[i] = row[i] === undefined ? '' : row[i];
    }
    return formatRow(padded, widths, options);
  });

  return lines.join('\n');
}
