/* ---------- the almanac: what everything is, where it comes from, what it is for ---------- */
export const lower = (s) => s.toLowerCase();

export const listWords = (a) =>
  a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
