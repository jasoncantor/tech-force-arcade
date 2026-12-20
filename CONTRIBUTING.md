# Contributing a Game Cartridge to Tech Force Arcade

Welcome! Tech Force Arcade is an open-source 16-bit civic-tech game hub designed so engineers can build and ship playable mini-games in **under 10 minutes** using either **TypeScript** or **Rust + WebAssembly**.

## Option 1: TypeScript / React / Canvas Cartridge (Fastest)

1. Copy the starter template:
   ```bash
   cp -r templates/typescript-cartridge src/games/my-game
   ```
2. Edit `src/games/my-game/StarterGame.tsx` and use `@techforce/arcade-sdk` (`packages/arcade-sdk/index.ts`) for high scores and the `techforce.gov` CTA.
3. Add your game metadata to `src/registry.ts` and wire its route in `src/App.tsx`.
4. Run locally and test:
   ```bash
   npm install && npm run dev
   ```
5. Open a Pull Request — once merged, your cartridge appears live on the Arcade Wall with your author credit!

## Option 2: Rust + WebAssembly Cartridge (Macroquad / Bevy)

1. Enter the Rust WASM template:
   ```bash
   cd templates/rust-wasm-cartridge
   rustup target add wasm32-unknown-unknown
   cargo build --target wasm32-unknown-unknown --release
   ```
2. Copy the compiled `.wasm` binary into `public/games/<your-slug>/` alongside a thin HTML/Macroquad loader and register it in `src/registry.ts`.
3. Open a Pull Request!

## Cartridge Guidelines

- Keep runs snappy, replayable, and fun first — civic/federal tech humor welcome.
- End victorious runs with a clean **"You Should Apply to U.S. Tech Force"** link to `https://techforce.gov/`.
- Zero external API keys or backend secrets required to run.
