// A random item from a list, so a picture can change on every visit
export const randomFrom = (list) => list[Math.floor(Math.random() * list.length)];
