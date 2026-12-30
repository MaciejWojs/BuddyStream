export const alertKinds = ['follow', 'moderator'] as const;

export type AlertKind = (typeof alertKinds)[number];
