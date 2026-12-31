import {expect, test} from 'vitest';
import {extend} from '../src/drawing/strokes';

test('continues the current stroke inside the canvas', () => {
    expect(extend([[[10, 10]]], [[10, 10], [20, 10], [30, 10]])).toEqual([[[10, 10], [20, 10], [30, 10]]]);
});

test('stops at the edge and starts a new stroke on return', () => {
    const strokes = extend([[[200, 50]]], [[200, 50], [312, 50], [312, 100], [200, 100]]);
    expect(strokes).toEqual([[[200, 50], [256, 50]], [[256, 100], [200, 100]]]);
});

test('ignores movement that stays outside, but keeps a quick pass across the canvas', () => {
    expect(extend([], [[-10, 50], [-10, 90]])).toEqual([]);
    expect(extend([], [[-64, 128], [320, 128]])).toEqual([[[0, 128], [256, 128]]]);
});
