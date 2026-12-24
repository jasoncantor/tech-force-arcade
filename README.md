# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Treasury Run · Jason Cantor

Use Node 24, run `npm ci` and `npm run dev`, then open `/treasury-run` in a WebGL 2 browser. Press Enter or Xbox A for free drive. Press F or Xbox X for a timed delivery.

Follow the road arrows through gates 1 and 2, then cross the finish. The red dot marks the next gate on the map. Deliveries start with 65 seconds. Each checkpoint adds 20 seconds and each crash or recovery costs two. Bonds refill boost and earn 10,000 points each. A successful delivery earns 250,000 plus 2,500 per full second remaining. The arcade SDK saves your best delivery locally.

| Action | Keyboard | Xbox (standard browser mapping) |
| --- | --- | --- |
| Steer | A/D or left/right | Left stick or D-pad |
| Accelerate / brake and reverse | W/S or up/down | RT / LT |
| Handbrake / boost | Space / Shift | B / A or RB |
| Chase or hood camera | C | X |
| Look back / orbit | Q / — | LB / right stick |
| Recover | R | Y |
| Pause | P or Escape | Menu |
| Resume or retry after finish | Enter | A |
| Return to title while paused or finished | B | B |
| Toggle sound | M | On-screen button |

Press a controller button with the page focused to connect. On touchscreens, hold the steering and pedal buttons together. Leaving the tab or disconnecting the controller pauses play.

Run `node --test tests/treasury-run.test.mjs` for physics, delivery and simulated gamepad checks. Run `npm run build` and `npx oxlint src/games/treasury-run tests/treasury-run.test.mjs src/App.tsx src/registry.ts` to validate the cartridge and integration.
