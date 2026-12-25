# World
**In:** colour-scripted day, cloud sky, chunked terrain, water with mirror and refraction, GI probe volume, cascaded sun shadows, HDR pipeline.
**Next:** erosion, Veil Falls, tuning every hour, judge rounds.

## For other streams
- Stock lit materials get aerial perspective, cloud shadows, shadows and bounced light with no work. Do not add your own sun or hemisphere light outdoors.
- Custom shaders: `groundcolor.ts` (soil colour, grass cover), `gi.ts` (`giUniforms`, `GI_GLSL`), `atmos.ts` (`atmosUniform`, `ATMOS_GLSL`: `cloudShade`, `applyAir`), `water.ts` (`ripple(x, z, strength)`).
- Set `object.userData.noReflect = true` on grass, small props and particles so the lake mirror skips them.
- Sun and sky are HDR; the pipeline tone maps. Emissive above about 1 blooms.
