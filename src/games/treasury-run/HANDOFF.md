# Treasury Run — work in progress

This cartridge is being continued in Devin Cloud. The current files are a foundation, not a finished playable cartridge.

## Requested outcome

Build a browser-based U.S. Treasury racing game inspired by the paper-and-red-stamp styling of Universal Paperwork at https://arcade.justinadelman.com/paperwork. The user specifically requested driving freely in real 3D space, like a conventional third-person racing game, rather than the earlier flat road projection. Xbox controller support is required, with keyboard controls as well.

Integrate into Justin Adelman's `onequbitaway/tech-force-arcade` repository. Follow `CONTRIBUTING.md`, add a `/treasury-run` route and registry entry, credit Jason Cantor, use the arcade SDK for scores, and include the U.S. Tech Force application link after a successful timed delivery. The local GitHub account has READ access upstream, so the intended delivery is a pull request from `jasoncantor/tech-force-arcade`, branch `feat/treasury-run-3d`, into upstream `main`. Do not merge the PR or deploy the live site.

## Current implementation

- `engine.ts`: standalone TypeScript driving model. Actual X/Z position, velocity, yaw, steering, tire slip, handbrake, braking/reverse, boost, terrain height, collision handling, a closed circuit, ordered checkpoint gates, free drive, timed delivery, traffic, bond pickups, lap timing, pause, and recovery.
- `world.ts`: Three.js renderer with procedural Treasury headquarters, office blocks, Washington Monument, courtyard fountain, trees, streetlights, roads, checkpoints, terrain, sky, shadows, modeled armored truck and traffic, rotating bonds, skid marks, chase/hood camera, right-stick orbit, and disposal.
- `input.ts`: keyboard, standard-mapped browser Gamepad API input, touch input state, disconnect/focus handling, and discrete button actions.
- `audio.ts`: optional synthesized Web Audio engine and event sounds. Sound defaults off and is initialized after user interaction.
- Three.js and its TypeScript types were added and locked in package.json/package-lock.json.

No React game component, CSS, route integration, registry entry, cover image, or tests have been added yet. The new modules have not been exercised in a real browser. Do not assume the physics, visuals, or gamepad behavior are verified.

Before handoff, `npm run build`, targeted Oxlint for this cartridge, and `git diff --check` passed. The build currently renders only the existing games because the new cartridge has not been routed yet.

## Remaining work

1. Implement `TreasuryRunGame.tsx` and scoped CSS. Own game/input/world/audio lifetimes, requestAnimationFrame, resize, cleanup, and a restrained HUD. Default to free drive, offer timed delivery, show real speed/gear and a minimap, and provide start/pause/resume/retry/help/audio/camera/fullscreen controls.
2. Finish controls: Xbox left stick steering, RT acceleration, LT brake/reverse, A/RB boost, B handbrake/back while paused, X camera (or timed delivery from title), Y recover, Menu pause, right stick camera, LB look back. Keyboard WASD/arrows, Space handbrake, Shift boost, C camera, R recover, Enter start/resume, Escape/P pause, F timed delivery, M sound, Q look back. Focus the driving surface after starting; preserve native button accessibility.
3. Add touch buttons for small screens, a useful WebGL-unavailable fallback, and reliable pause/reset of inputs when hidden, blurred, or disconnected. Handle context loss and fullscreen errors gracefully.
4. Visually inspect and tune the Three.js scene, camera, lighting, road normals, terrain, vehicle placement, collisions, and handling. These are currently untested. Make sure all rendering resources and listeners are disposed on route changes/React Strict Mode remounts.
5. Add the route and lazy-load the new game/Three.js so existing games do not pay its download cost. Add a registry cartridge, a real rendered cover image in public/assets, and update the catalog's open-slot number.
6. Add focused tests for genuine free movement, reverse, grip/handbrake, recovery, collisions, ordered checkpoints, pause, timed completion, and gamepad mapping. Run TypeScript/build, lint, and a real-browser smoke test. Check responsive layout, screenshots, inputs, camera switches, complete delivery, teardown/re-entry, and console errors.
7. Update the README with controls and validation, remove this temporary handoff document, commit, push, and open the upstream PR. Report the PR and preview details.

## Environment and context

The existing repo is React + TypeScript + Vite, with IBM Plex Mono / Space Grotesk, warm paper, black rules, and restrained red accents. It has no test script yet. Keep the changes specific to this cartridge.

Use Node 24 (or a current supported Node version). The local default Node was 16, so dependency installation used `npx --yes --package=node@24 --package=npm@11 npm ...`; do not assume that workaround is needed in Cloud. No API keys or external art assets are required.

An earlier native macOS prototype remains installed on the user's Mac. The user then changed the target to web and requested the Cloud handoff. Continue the web repository; native development is no longer the active objective.
