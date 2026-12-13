// Frozen independently of the upstream tests and blind answers.
export function cases(entry) {
  const rows = [];
  const add = (args, expected) => rows.push({ args, expected });
  if (entry === 'Compare') {
    // Ordered equivalence classes, including invalid strings and shorthand.
    const ranks = [['', '1'], ['v0'], ['v1', 'v1.0.0+build'], ['v1.0.1-rc'],
      ['v1.0.1'], ['v1.1'], ['v1.10'], ['v2']];
    ranks.forEach((xs, i) => ranks.forEach((ys, j) => {
      for (const x of xs) for (const y of ys) add([x, y], Math.sign(i - j));
    }));
  } else if (entry === 'length') {
    const bounds = [null, -1, 0, 1, 2];
    for (const s of ['', 'a', '🍐', 'xy', 'abc']) for (const lo of bounds) for (const hi of bounds) {
      if (lo !== null && hi !== null && lo > hi) continue;
      const n = [...s].length;
      add([s, lo, hi], lo < 0 ? 'negative-min' : hi < 0 ? 'negative-max' :
        (lo === null || n >= lo) && (hi === null || n <= hi));
    }
  } else {
    if (entry !== 'withoutTrailingSlash') throw new Error('Unknown entry');
    const strip = s => s.replace(/\/$/, '') || '/';
    for (const path of ['/', '/a', '/a/', '/a//']) for (const suffix of ['', '?x', '?x?y', '#f', '?x#f', '#f?x', '?x=/']) {
      for (const respect of [true, false]) {
        add([path + suffix, respect], respect ? strip(path) + suffix : strip(path + suffix));
      }
    }
  }
  return rows;
}
