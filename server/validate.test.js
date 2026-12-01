import test from 'node:test'; import assert from 'node:assert';
import { sniff, validEmail, cleanName } from './validate.js';
const pad = (a) => Buffer.concat([Buffer.from(a), Buffer.alloc(16)]);
test('detects jpg/png/webp', () => {
  assert.equal(sniff(pad([0xff, 0xd8, 0xff])), 'jpg');
  assert.equal(sniff(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'png');
  assert.equal(sniff(Buffer.from('RIFF....WEBPxxxx')), 'webp');
});
test('rejects disguised files', () => { assert.equal(sniff(Buffer.from('<?php echo 1; ?> padding padding')), null); assert.equal(sniff(Buffer.from('GIF89a......')), null); });
test('email + name rules', () => { assert.ok(validEmail('a@b.co')); assert.ok(!validEmail('nope')); assert.equal(cleanName('  Ravi   Patel '), 'Ravi Patel'); });
