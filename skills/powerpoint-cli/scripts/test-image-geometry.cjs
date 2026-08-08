'use strict';

const assert = require('node:assert/strict');
const { containBox, relativeError } = require('./image-geometry.cjs');

function close(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: expected ${expected}, actual ${actual}`);
}

const portrait = containBox({ x: 10, y: 20, w: 362, h: 712 }, 960, 1086);
close(portrait.w / portrait.h, 960 / 1086, 'Portrait aspect ratio');
close(portrait.x, 10, 'Portrait x');
close(portrait.y, 20 + (712 - portrait.h) / 2, 'Portrait vertical centering');

const landscape = containBox({ x: 30, y: 40, w: 1118, h: 192 }, 960, 600);
close(landscape.w / landscape.h, 960 / 600, 'Landscape aspect ratio');
close(landscape.y, 40, 'Landscape y');
close(landscape.x, 30 + (1118 - landscape.w) / 2, 'Landscape horizontal centering');

assert.ok(relativeError(1.6, 1.6) === 0, 'Relative error should be zero for equal ratios.');
assert.throws(() => containBox({ x: 0, y: 0, w: 0, h: 100 }, 100, 100), /positive number/);

process.stdout.write('Image geometry tests passed.\n');
