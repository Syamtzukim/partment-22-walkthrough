# Apartment 22 · Design C

## Run the walkthrough

Open Apartment-22-Tour.html in a WebGL 2 browser with hardware acceleration. This standalone file includes the materials, backdrop, interactive floor plan and all scripts. It can run offline. The packaged file was tested in desktop Safari.

## Controls

- Drag the view to look around. Click an unobstructed floor point to walk toward it. Movement stops at obstructions or slides along them. Use the room menu to jump across the apartment.
- Walk using WASD or the arrow keys, hold Shift to move faster, and turn with Q or E. Scroll to change the field of view. Touch devices have a thumbstick.
- Use M or Explore rooms to choose a destination. Open 3D plan & dimensions from there for the orbit and top views. Return with Back to walkthrough.
- Use the sun or moon for daylight or dusk. H hides or restores controls. Home returns to the entrance.

## Build and test

Run these commands in the extracted directory. Python 3 builds the portable page. Node.js runs the optional tests. Both use only standard libraries.

    python3 build.py Apartment-22-Tour.html
    node verify-plan.cjs
    node verify.cjs

For development, serve dist as the static root, for example with python3 -m http.server 8000 --bind 127.0.0.1 --directory dist. Open index.html for the tour, layout.html for the independent plan or review.html for 11 daylight camera views and one dusk view. Opening the unbundled tour using file URLs can trigger browser texture restrictions. For an offline camera review, run the following from the source directory.

    python3 -c "import build,pathlib; pathlib.Path('Review.html').write_text(build.pack('review'))"

The checks exercise 80 camera configurations, validate mesh data, verify destination markers, test collisions and trace routes through the furnished space on a 4 cm grid.

## Code guide

- dist/plan.js records the shared plan traced from the supplied 914 × 1280 sheet. Horizontal coordinates are (1206 − sheet Y, sheet X − 115) scaled at 0.015 m per pixel. World Y points upward.
- dist/architecture.js creates the apartment shell, doors, openings, laundry screen, lighting and balcony. dist/mesh.js defines materials, transforms, meshes and collision footprints. dist/objects.js and dist/rooms.js build furniture, fabrics, fittings and decoration in metres.
- dist/navigation.js contains room views, map positions and collision tests. When moving furniture, also update its block footprint and rerun verify.cjs. The camera has a standing height of 1.54 m and a collision radius of 0.172 m.
- dist/renderer.js and dist/shaders.js implement the WebGL 2 pipeline. A sunlight shadow map, a volume approximating indirect illumination, local reflection probes, bathroom mirror passes and screen-space contact shadows support the lighting. The renderer lowers pixel count during motion, refines the still frame, then idles.
- dist/assets contains a generated material atlas and a generated skyline. The interiors and furniture are procedural geometry.
- dist/index.html, tour.js and tour.css provide the interface and controls. The embedded layout uses layout.html, layout.js, layout.css and scene.js.

## Design assumptions

The confirmed ceiling height is 2.80 m. Dining sits between the kitchen and living room. The primary bedroom entrance leads to the sleeping area and private bathroom. The screened exterior laundry drying recess (מסתור כביסה) has no assumed walking surface. The plan lists about 97 m² indoors and 11 m² of balcony. Its visible clear balcony rectangle measures approximately 4.35 × 2.08 m. Verify site dimensions before ordering furniture or planning construction.

Doors are fixed open inside, the front door is closed and the middle balcony opening allows passage. Window heights, railing details, fittings, furniture and finishes are design assumptions. The outlook and sunlight are illustrative. The protected room is represented visually only. The graphics approximate reflections and indirect light, and performance depends on the device.

## iPhone edition

Run python3 build.py Apartment-22-iPhone.html to build the complete touch and desktop edition. For the optional Mac Wi-Fi launcher place that file beside wifi.py and Start-iPhone.command from the separate Wi-Fi package. The Safari app itself depends only on WebGL 2 and browser APIs. The mobile profile uses smaller depth and reflection targets, typed geometry storage, compressed JPEG assets and a smaller illumination volume.

Use the left thumbstick to move. Drag another finger to turn at the same time. Tap an open patch of floor to walk or pinch to change field of view. Use the map or the name at the top for quick travel and the plan. The window adapts to rotation and respects the phone's safe areas. Run node verify-touch.cjs to check touch handling with synthetic pointer events.

## Web hosting

Publish the dist directory as a static site. The main page is dist/index.html. The standalone downloads are generated separately with build.py.
