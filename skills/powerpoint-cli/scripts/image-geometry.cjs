'use strict';

function positiveNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`${label} must be a positive number.`);
  return number;
}

function containBox(box, naturalWidth, naturalHeight) {
  const x = Number(box.x) || 0;
  const y = Number(box.y) || 0;
  const frameWidth = positiveNumber(box.w, 'Frame width');
  const frameHeight = positiveNumber(box.h, 'Frame height');
  const sourceWidth = positiveNumber(naturalWidth, 'Natural image width');
  const sourceHeight = positiveNumber(naturalHeight, 'Natural image height');
  const sourceRatio = sourceWidth / sourceHeight;
  const frameRatio = frameWidth / frameHeight;

  if (sourceRatio >= frameRatio) {
    const height = frameWidth / sourceRatio;
    return { x, y: y + (frameHeight - height) / 2, w: frameWidth, h: height };
  }

  const width = frameHeight * sourceRatio;
  return { x: x + (frameWidth - width) / 2, y, w: width, h: frameHeight };
}

function relativeError(actual, expected) {
  const expectedNumber = positiveNumber(expected, 'Expected value');
  return Math.abs(Number(actual) - expectedNumber) / expectedNumber;
}

module.exports = { containBox, relativeError };
