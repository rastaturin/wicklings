// What is drawn for each person. It is kept here and not on the person: drawing only ever reads the village.

/** @type {WeakMap<Folk, any>} see embody() in people/walk.js */
export const bodies = new WeakMap();
