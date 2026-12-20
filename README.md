# FPV Lab

FPV Lab is an interactive introduction to first-person-view quadcopters. A shared Three.js model supports inspection, exploded views, signal animations, guided and challenge assembly, and a simplified flight exercise.

## Run locally

Use Node.js 22.14 or newer in the Node 22 line and npm. The browser needs WebGL 2. Open a terminal in this directory and run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The development server normally uses port 5173 and chooses another port if that one is busy. No keys, backend or accounts are required.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the Vitest suite once |
| `npm run build` | Type-check and generate the production files in `dist/` |
| `npm run preview` | Serve the most recent production build locally |
| `npx prettier --write --no-semi --single-quote src tests` | Format source and tests |

## First session

1. Drag the model to orbit. Use the wheel to zoom, right-drag to pan, or pinch and slide with two fingers. A click selects a part. A double-click isolates it. Use the view menu for orthogonal directions and the reset arrow for the original perspective.
2. Select **Exploded view** to separate the assemblies. Drag the slider to compare layers. **Reassemble** returns the pieces to their modeled positions.
3. Open **Parts** to search by name or abbreviation. Select **Show on drone** to find an onboard part. Bench accessories have their own viewer.
4. Open **Systems** and choose the motor to explore the rotating cutaway. For video, power, sensors or radio, use the color keys to compare routes and **Follow the signal** to visit individual stops.
5. In **Build**, drag a group to the orange preview or select it and tap the target. Guided mode adds an automatic placement option. Challenge mode requires choosing the group and its target. Each stage represents a group of related parts.
6. In **Flight**, move the sticks or focus one and use the arrow keys. Inputs stay where you leave them for comparisons. Use the center button to reset them. The four view options include a simultaneous external and onboard view.
7. Choose lessons along the bottom. A correct quiz answer records completion. In lesson 20, identify a part before answering the final question. **Library** opens the technical references, layer explorer, tour and identification activity.

On smaller screens, tap the title above the lesson strip to open or close the information sheet. The bottom navigation rail scrolls horizontally on narrow phones. Press Escape to leave an inspection or return to the lesson.

Progress, assembly history and preferences use local storage under `fpv-lab-v1`. They belong to the browser and origin. Clearing site data removes them. If storage is blocked, the current session still works.

## Architecture

| Location | Responsibility |
| --- | --- |
| `src/entry.tsx`, `src/main.tsx`, `src/icon.tsx` | React entry, responsive workbench, camera controls, progress and lesson strip |
| `src/panels.tsx`, `src/sim.tsx` | Lesson activities, inspector, library, quizzes, playback controls, tray and stick interaction |
| `src/state.ts` | Zustand store, navigation, persistence, routes and staged placement rules |
| `src/lessons.ts`, `src/catalog.ts` | Lesson copy, quiz choices, subjects, component explanations and relationships |
| `src/model.ts` | Procedural geometry, textures, material batching, independently selectable groups, rotor pivots and separation vectors |
| `src/scene.ts` | WebGL renderer, studio environment, camera interpolation, picking, clipping, annotation projection, system paths, animation and miniature rendering |
| `src/course.ts`, `src/physics.ts` | Procedural first-person course, instanced trees, simulated camera and relative rotor mixing |
| `src/*.css` | Design tokens, desktop, tablet and phone layouts, high-level motion preferences |
| `tests/lab.test.tsx` | Lesson transitions, data integrity, initial render, assembly, state resets, progress and rotor mixing |

The renderer loads dynamically and creates the model locally. Loading progress tracks construction milestones. The miniatures render progressively from the same geometry. The renderer batches static geometry within each selectable assembly, skips idle redraws and lowers pixel density when sustained animation frames run slowly. **Reduced quality** caps pixel density. **Reduce motion** starts from the operating system preference and skips camera easing and automatic separation playback.

To add a lesson, extend the matching title, preview, subject and content entries, add the exercise transition in `panels.tsx`, and update the course length checks and UI bounds. To add a part, give it a matching catalog key, model group and assembly stage, or mark it as external equipment.

## Model and simulation boundaries

The drone, headset, charger, transmitter, decals, terrain, logo and procedural material textures are original to this project. No third-party drone mesh, proprietary image or reference-site code is included. The lesson strip and contextual learning pattern were inspired by [Learn ESP32](https://learn-esp32.vercel.app/).

The model illustrates a possible quad layout. Its dimensions, wiring, cut planes and assembly sequence are educational approximations. Cross-sections expose only modeled detail. The motor includes its own internal geometry. The assembly exercise checks groups against projected targets and does not perform collision detection, electrical checks or torque verification.

The flight view uses a bounded pose and a relative four-output mixer near hover. It illustrates trends without integrating a vehicle trajectory, aerodynamic drag or a real flight controller. The onboard view is a synthetic course with a matched attitude cue. Both virtual eyepieces show the same monocular image. The signal map simplifies timing and power regulation. Its animation speed does not represent latency. The failure exercise describes a possible outcome. Real hardware behavior and failsafe settings vary.

## Technical reading

- The electronics, control and battery lessons draw on [PX4 basic concepts](https://docs.px4.io/main/en/getting_started/px4_basic_concepts), [PX4 battery fundamentals](https://docs.px4.io/main/en/config/battery) and [ArduPilot motor and ESC documentation](https://ardupilot.org/copter/docs/connect-escs-and-motors.html).
- The image path uses [DJI’s description of transmission and control links](https://support.dji.com/help/content?customId=en-us03400007239&documentType=artical&lang=en). The lab illustrates separate control and video hardware.
- Motion and positioning lessons use [Analog Devices on gyroscopes and accelerometers](https://www.analog.com/en/resources/faqs/faq_what_is_an_accelerometer_and_a_gyroscope.html) and [GPS.gov on positioning](https://www.gps.gov/trilateration).
- Motor and flight principles reference [Oriental Motor’s brushless motor overview](https://www.orientalmotor.com/products/pdfs/F_TecRef/TecSpdCnt.pdf#page=4) and the [University of Washington flight activity](https://pita.ess.washington.edu/wp-content/uploads/sites/6/2019/06/Flight-Leader-Information-Packet-v1.1.pdf#page=13).
- The US example in lesson 19 refers to [FAA recreational flying guidance](https://www.faa.gov/uas/recreational_flyers). Check the rules for your location.

## Libraries and attribution

Three.js and its RoomEnvironment, OrbitControls, RoundedBoxGeometry and geometry utilities are distributed under the MIT license. React, Zustand and Vite are MIT licensed. Icons use Lucide React under the ISC license with applicable Feather attribution. Inter and IBM Plex Mono are served locally through Fontsource under the SIL Open Font License. See the installed packages for their license texts and the lockfile for exact versions.

## Deploy on Vercel

1. Run the tests and production build locally. Commit the source and lockfile to your own Git repository. Exclude `node_modules/` and `dist/`.
2. In Vercel, import that repository as a new project. Set the root to the directory containing `package.json`. Select the **Vite** preset if auto-detection does not select it.
3. Use `npm ci` for installation, `npm run build` as the build command and `dist` as the output directory. No environment variables or server routes are required.
4. Deploy a preview. Verify WebGL rendering, the FPV feed, responsive layout and a quiz reload on that origin before promoting to production.

See [Vercel frontend framework support](https://vercel.com/docs/frameworks/frontend) and [Vercel build settings](https://vercel.com/docs/builds). The application uses a single document and internal state, so it requires no path rewrites.
