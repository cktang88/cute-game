# World
**In:** colour-scripted day, cloud sky, chunked terrain, water with mirror and refraction, GI probe volume, cascaded sun shadows, HDR pipeline.
**Next:** erosion, Veil Falls, tuning every hour, judge rounds.

## For other streams
- Stock lit materials get aerial perspective, cloud shadows, shadows and bounced light with no work. Do not add your own sun or hemisphere light outdoors.
- Custom shaders: `groundcolor.ts` (soil colour, grass cover), `gi.ts` (`giUniforms`, `GI_GLSL`), `atmos.ts` (`atmosUniform`, `ATMOS_GLSL`: `cloudShade`, `applyAir`), `water.ts` (`ripple(x, z, strength)`).
- Set `object.userData.noReflect = true` on grass, small props and particles so the lake mirror skips them.
- Sun and sky are HDR; the pipeline tone maps. Emissive above about 1 blooms.
- **Ground moved (once):** the rim, plateau cliff and open hills are now eroded (`src/world/erosion.ts`, made by `tools/erode.mjs`). Paths, landmark flats and shores did not move. Veil Falls now lands in a plunge pool (`PLUNGE` in layout.ts, centre 127,-115, radius about 7.5) that joins the lake, so the `falls` point of interest is over water: place things on its banks, not at its centre.
