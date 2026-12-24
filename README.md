# Personal website

A cyclist rides in place while a tiny Istanbul turns under him. Built with Three.js and Vite. All models are made in code, so there are no model files.

## Run it

Needs Node 22.12 or newer, and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # writes dist/
pnpm preview    # serves dist/ to check the final build
```

## Deploy to Cloudflare

```sh
pnpm wrangler login   # once
pnpm run deploy       # "run" is needed: plain "pnpm deploy" is a different pnpm command
```

This uploads `dist/` as a static site on Cloudflare Workers and prints a `workers.dev` address. The project name is in `wrangler.jsonc`. To use your own domain, open the project in the Cloudflare dashboard and add it under Settings, Domains & Routes.

## Before going live

- [ ] Replace the sample email, GitHub and LinkedIn in `index.html`. The road signs read them from there.
- [ ] Put your full domain in the `og:image` tag in `index.html`, so shared links show the picture.

## Where to change things

| What                                                                         | Where                                                                    |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Contact details, name, text                                                  | `index.html`                                                             |
| The look visitors see: jersey, my wife's hijab and dress, sky, weather, time | Customize panel, then Save. It is stored in `src/look.json`              |
| Jobs on the experience road                                                  | The `jobs` list in `index.html`. How the road looks: `src/scene/trip.js` |
| Jersey and sky options in the Customize panel                                | `JERSEYS` and `SKIES` in `src/theme.js`                                  |
| Bike, helmet and skin colours                                                | `M` in `src/scene/rider.js`                                              |
| Riding and sprint speed, light                                               | top of `src/scene/index.js`                                              |
| Where buildings, cats and signs stand                                        | `src/scene/world.js`, and `SIGN_SPOTS` in `src/scene/signs.js`           |
| My wife: eyes, skin, heart, place                                            | `src/scene/wife.js`                                                      |
| How each object looks                                                        | `src/scene/props.js`                                                     |
| Shape of the land, sea and road                                              | `src/scene/shape.js` (change `road` and its derivative `roadD` together) |

To look at one place while developing, use the browser console: `__scene.show({ t: 1.02, night: 1 })`. `t` goes from 0 to 6.28 around the planet. `__scene.play()` starts the ride again.

## Customize panel

Only you see it. The Customize button appears with `pnpm dev` and is left out of the build, so it is not on the deployed site.

1. Run `pnpm dev`, press Customize and pick a jersey, hijab and dress colours, sky, weather and time.
2. Press Save. This writes `src/look.json`. Undo goes back to the last saved look.
3. Run `pnpm run deploy` (and commit `src/look.json` if you use Git).
