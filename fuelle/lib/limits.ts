// Plan limits (2 free songs, 30 seconds, locked lessons) are OFF: Fuelle is a personal tool for now.
// To switch them on for a public version, set NEXT_PUBLIC_LIMITS=on in .env.local and rebuild.
export const LIMITS_ON = process.env.NEXT_PUBLIC_LIMITS === 'on'
export const FREE_SONGS = 2
export const FREE_SECONDS = 30
export const MAX_MINUTES = { free: 6, basic: 6, pro: 10 } as const
/** Is this lesson closed to the user? Never, while the limits are off. */
export const lessonLocked = (free: boolean, plan: 'free' | 'basic' | 'pro') => LIMITS_ON && !free && plan === 'free'
