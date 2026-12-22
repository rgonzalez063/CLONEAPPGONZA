// What each plan allows. Set NEXT_PUBLIC_LIMITS=off (in .env.local) to remove every limit, for example on your own computer or in class.
export const LIMITS_ON = process.env.NEXT_PUBLIC_LIMITS !== 'off'
export const FREE_SONGS = 2
export const FREE_SECONDS = 30
export const MAX_MINUTES = { free: 6, basic: 6, pro: 10 } as const
