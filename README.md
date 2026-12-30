# Bloom : Vs code/Antigravity extenstion . 

A collapsible Explorer view with six independently animated flower heads and buds in a single selected theme. The 13 choices range from red spider lilies to snowdrops. The scene runs locally with Three.js and requires WebGL 2.

## Try it

Install bloom-0.8.0.vsix using Extensions → Install from VSIX. Expand Bloom under Explorer. The gear opens the flower picker in settings. Drag a flower to turn it, tap a petal to flex it, or double-click to reset the view. Choose **Bloom: Preview Bloom** from the Command Palette while idle to see a cascade.

For the standalone demo open preview.html after building. The buttons let you preview individual editor states. Choose Work to see the camera slowly approach and shift focus. Move the pointer past a flower to stir its petals. Faster sweeps create a stronger breeze. The standalone preview cycles through Bloom and staggered closure until you choose another state. In the extension, blooms follow editor events and return to rest. After about 8.5 seconds one mature petal detaches. Reduced motion disables the breeze, camera movement and falling petal. Each arrangement has a one-in-twelve chance of a single companion with unusual pigmentation.

The Lilies theme combines Oriental, Stargazer, Asiatic, Tiger, trumpet and recurved lily studies. It retains the original "Ivory lily" setting for compatibility. Each theme uses a family of procedural variations, not six verified named cultivars. Heads have separate pigmentation, curves, vertex deformation, orientation, and opening and closing schedules. Some enter from the edges of the frame.

## Editor events

- Text changes in files and untitled documents briefly stir the buds.
- Tasks and shell-integrated terminal commands keep the composition active while they run. The last tracked job's known zero exit starts the full cascade. A nonzero exit produces a small contraction and droop. Unknown exits and cancellations release the pending state quietly.
- Tests launched in a tracked task or integrated shell use the same exit semantics. A persistent watcher stays active. Native test-runner results are not read directly.
- An agent adapter can call the following VS Code commands through commands.executeCommand with the same optional string job ID throughout a run.

| Command | When to call |
| --- | --- |
| bloom.start | Prompt submitted. A short anticipatory phase blends into ongoing work. |
| bloom.generate | Code generation begins. |
| bloom.finish | The agent delivers the final successful response. |
| bloom.cancel | The run is cancelled. |

The extension does not inspect terminal output, chat transcripts or document contents. It has no built-in chat provider adapter. Antigravity requires compatible Explorer webviews, command APIs and WebGL 2.

## Rendering

Each petal has five procedural shape targets, individually timed vertex interpolation and a damped tip response. The buds, intermediate blooms and open flowers have distinct geometry. Petal normals change with the geometry. Curvature, pigmentation, vein density, tissue folds and opening order vary with the flower. A directional shadow map and matte material use locally generated pigment, roughness and normal maps. Tissue absorption and occlusion are approximations. The models are botanical interpretations built from geometry, without photographs, video frames or scans.

Some anatomical references used for the procedural models come from the NC State Extension Plant Toolbox. See [red spider lily](https://plants.ces.ncsu.edu/plants/lycoris-radiata/), [lotus](https://plants.ces.ncsu.edu/plants/nelumbo-nucifera/), [lily](https://plants.ces.ncsu.edu/plants/lilium-longiflorum/), [sunflower](https://plants.ces.ncsu.edu/plants/helianthus-annuus/), [snowdrop](https://plants.ces.ncsu.edu/plants/galanthus-nivalis/) and [California poppy](https://plants.ces.ncsu.edu/plants/eschscholzia-californica/). Evening Star is an artistic name for a [balloon flower](https://plants.ces.ncsu.edu/plants/platycodon-grandiflorus/) study.

## Development

Use Node 22 or newer. Run npm ci, npm run build, then press F5 in VS Code. Run npm test for state and geometry checks and npm run package for a VSIX. The build bundles Three.js and its license locally. The geometry tests exercise the actual meshes with a stub renderer. Use the browser preview to inspect lighting and WebGL output.
