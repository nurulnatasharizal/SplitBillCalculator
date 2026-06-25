// Shared cosmetic helpers: each person gets a stable colour + emoji avatar by index.
export const PALETTE = ['bg-lime', 'bg-coral', 'bg-sky', 'bg-grape', 'bg-sun', 'bg-mint'];
export const AVATARS = ['🦊', '🐙', '🐝', '🦄', '🐸', '🦁', '🐼', '🦖', '🐧', '🐳'];

export const colorFor = (i: number) => PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
export const avatarFor = (i: number) => AVATARS[(i < 0 ? 0 : i) % AVATARS.length];
