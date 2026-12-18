# World architecture

## Design requirements
Photorealistic miniature sandstone ribbon, tactile ivory, brushed metal and brass, optical glass, coral, mint, amber and electric blue. No buildings, stickmen, cards or floating unsupported exhibits. Every mechanism is grounded, deliberate and free of unintended overlap. Lighting and topology must remain consistent across all portions.

## Coordinate contract
Blender Z-up, units shared across modules. GLB exports Y-up for Three.js. Each module keeps editable source and a machine-readable join contract. Portion 01 owns the world start and publishes an exit at x=4.8, ribbon front y=-0.83, back y=1.04, top z=0.52 and bottom z=0.02. Conduit center: (4.8,-0.48,0.69), radius 0.092, direction (0.97142,0.23746,0). Extend the same spline and join sandstone outlines before the final bevel. Do not overlap separate islands or manufacture a seam.

## Runtime
Three.js for interactive real-time preview, orbit and scroll-guided camera, physical controls, glTF assets. Blender/Cycles is the offline visual benchmark. Future combined preview must load all approved portions and maintain camera continuity. Target 30–60 FPS depending on device, with evidence rather than promises.

## Quality gates
Check geometry mounting, reel movement, collision clearance, joined ribbon, pipeline connectivity, readable engraved text, meaningful controls, image sharpness, and mobile/desktop performance. Automated checks cannot substitute for final visual and device review.
