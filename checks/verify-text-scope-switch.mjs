// The Edit Text panel must not lock the Selection dropdown behind a pending
// edit, and changing scope must not commit first. A failed commit used to
// cancel the scope change, leaving the "use Paragraph" advice unreachable.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const source = await readFile('components/online-text-editor.tsx', 'utf8');

const select = source.match(/<select\s+aria-label="Text selection"[\s\S]*?<\/select>/);
assert.ok(select, 'the Text selection control is still rendered');

const disabled = select[0].match(/disabled=\{([^}]+)\}/);
assert.ok(disabled, 'the Text selection control still has a disabled condition');
assert.equal(
  disabled[1].replace(/\s+/g, ' ').trim(),
  'busy',
  'the Selection dropdown must only be disabled while busy, not while an edit is pending',
);

const selectFn = source.match(/async function select\([\s\S]*?\n  \}/);
assert.ok(selectFn, 'select() is still present');
assert.ok(
  /if \(pending && nextScope !== scope\)/.test(selectFn[0]),
  'select() must handle a scope change while pending before it tries to commit',
);
const scopeBranch = selectFn[0].indexOf('nextScope !== scope');
const commitCall = selectFn[0].indexOf('await apply()');
assert.ok(scopeBranch >= 0 && scopeBranch < commitCall, 'the scope change must run before any commit attempt');
assert.ok(
  /setValue\(typed\)/.test(selectFn[0]),
  'the typed text must be kept when the scope changes',
);

console.log('PASS: the Selection dropdown is not blocked by a pending edit, a scope change is handled before any commit, and the typed text is kept.');
