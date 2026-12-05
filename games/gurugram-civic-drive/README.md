# Civic Drive: Gurugram

The City Sort 3D page now opens a 3D civic-driving game set in Gurugram. The game uses local OpenStreetMap road and building-footprint data for the Cyber City / Phase III area, plus imported Kenney GLB commercial buildings, modular crossroads, street signs and traffic lights. It includes civic dispatch missions, a drivable car and bike, rewards, and neighborhood upgrades.

## Run it locally

Open `citySortGame.html` directly in Chrome or another desktop browser. The game now bundles classic scripts and the Gurugram map data so it can launch from a `file://` URL without a local server. It also works when the repository is hosted as a static website.

## Controls

- W / A / S / D: drive
- Space: brake
- Shift: handbrake
- E: use civic site
- Vehicle switch button: change car / bike

The map extract is © OpenStreetMap contributors and is available under the Open Database License (ODbL). Three.js includes its license in `assets/THREE-LICENSE.txt`.

The imported Kenney City Kit (Commercial 2.1) and City Kit Roads (2.2) models are CC0. Their original license files are in `assets/kenney-models/`; the GLB files are embedded into `assets/kenney-models-data.js` so the game can load them directly from a local file.
