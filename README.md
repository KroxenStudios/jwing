<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/junkwing-zug.svg">
    <img src="images/junkwing-zug-dunkel.svg" alt="Junkwing" width="420">
  </picture>
</p>

<h3 align="center">Build a vehicle out of parts. Drive it, fly it, or fight with it. Together with other players, in your browser.</h3>

<p align="center">
  <a href="https://kroxenstudios.github.io/jwing"><b>Play now</b></a>
  &nbsp;·&nbsp;
  <a href="https://kroxenstudios.github.io/jwing/info/">Info</a>
  &nbsp;·&nbsp;
  <a href="https://kroxenstudios.github.io/jwing/info/download/">Download</a>
  &nbsp;·&nbsp;
  <a href="https://kroxenstudios.github.io/jwing/info/presse/">Press Kit</a>
  &nbsp;·&nbsp;
  <a href="https://kroxenstudios.github.io/jwing/privacy">Privacy</a>
  &nbsp;·&nbsp;
  <a href="https://kroxenstudios.github.io/">About</a>
  &nbsp;·&nbsp;
</p>

---

## What is Junkwing?

Junkwing is a free multiplayer sandbox that runs in the browser, no install and no account needed to start. You get a parking lot, a pile of parts and a shared world. What you build is what you drive: every part has weight, every wing has a stall angle, every connection can break.

Build a go-kart, a 13-seat bus, a fire truck with a ladder, a propeller plane or a rocket that leaves the atmosphere. Other players see your vehicle live, and you can climb into theirs.

## What you can do

**Build**
Place wheels, engines, wings, propellers, thrusters, rockets, fuel tanks, parachutes, cameras, lights, servo motors and cannons. The preview tells you before you place a part whether it holds (green), hangs loose (yellow) or does not fit (red). Every part has its own settings: keys, steering angle, thrust, colour.

**Drive and fly**
Real physics, no scripted vehicle classes. Wheels with tyre values and suspension, wings that lift and stall, control surfaces for pitch, roll and yaw, tanks that run dry. The air gets thin with height, and in space a propeller does nothing. Clouds, day and night, water and a few planets are part of the world.

**Play together**
Everyone shares one world. Seats are shared too: get into another player's vehicle and ride along. The hangar shows vehicles from the community (top, new, best), with a review step before anything is published.

**Fight (optional)**
Short rounds with bases, king of the hill or an arena. Cannons with adjustable calibre, rapid-fire guns, aim motors that follow your mouse, and explosions with shockwaves that travel at the speed of sound. PvP can be switched off in the settings.

**Live somewhere**
Every player gets a house on a plot of their own. The house editor works with half-metre blocks, doors, hidden walls, furniture and loot for chests. There is also a city district with apartments (with real views out of the windows), roads, traffic, pedestrians and a race track.

**Earn and unlock**
Coins come from playing, from invites and from gift codes. Spend them on packs, effects, apartments and permanent objects that keep your vehicle standing in the world.

## Quick start

1. Open **https://kroxenstudios.github.io/jwing**
2. Pick a template in the hangar (or start from an empty frame)
3. Place a seat, wheels and an engine, press **X** to sit down
4. Drive with **W A S D**, change the view with **C**

The in-game help adapts to your device and shows only what fits your current build. It covers mouse and keyboard, touch and gamepad.

## Good to know

- English and German, switchable in the settings
- All sound is synthesized live, there are no audio files
- Your build is saved in the browser; an account adds saved vehicles, friends and messages
- Guests can play right away, a house stays for a short while after you leave

## About this repository

This repository is the public copy of the game as it is served on GitHub Pages. Changes arrive through pull requests. The server side (rooms, accounts, map) runs on Cloudflare Workers and is not part of this repository. File formats are documented where they matter, for example [`haus-format.md`](haus-format.md) for houses.

## Licence

[GNU General Public License v3.0](LICENSE). You may play, read, change and share Junkwing, commercially too. If you pass on a changed version, it has to stay under the GPL with its source code available.

Third-party libraries in `lib/` (three.js under MIT, Rapier under Apache-2.0) keep their own licences, see [`NOTICE`](NOTICE).

## Credits

Made by [KroxenStudios](https://kroxenstudios.github.io/about/), an independent studio from Germany.
