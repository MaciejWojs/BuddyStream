export const alertKinds = ['follow', 'moderator', 'ban'] as const;

export type AlertKind = (typeof alertKinds)[number];
