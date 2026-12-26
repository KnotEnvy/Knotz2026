export const part = (x, y, w, h, lost) => ({ lost, oval: [x, y, w, h] });

export const standing = (parts, level) => parts.filter(p => !(p.lost <= level)).map(p => p.oval);
