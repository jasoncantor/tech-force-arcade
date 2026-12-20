export type CartridgeRuntime = 'typescript-react' | 'typescript-canvas' | 'rust-wasm-macroquad' | 'rust-wasm-bevy';

export interface CartridgeManifest {
  slug: string;
  title: string;
  tagline: string;
  author: string;
  runtime: CartridgeRuntime;
  tags: string[];
  bannerImage: string;
  accentColor: string;
}

export const TECHFORCE_APPLY_URL = 'https://techforce.gov/';

export function reportArcadeScore(slug: string, score: number) {
  try {
    const key = `tf_arcade_best_${slug}`;
    const prev = Number(localStorage.getItem(key) || '0');
    if (score > prev) localStorage.setItem(key, String(score));
  } catch {
    // ignore storage errors
  }
}

export function getArcadeHighScore(slug: string): number {
  try {
    return Number(localStorage.getItem(`tf_arcade_best_${slug}`) || '0');
  } catch {
    return 0;
  }
}
