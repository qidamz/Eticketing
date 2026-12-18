# 3D Asset & Procedural Fallback Manifest

NEXORA 3D BOOKING ships with complete multi-part procedural Three.js / React Three Fiber PBR geometry so all three 3D environments render out of the box with zero broken external asset URLs.

If you upgrade to custom studio `.glb` / `.gltf` models, place them in `public/models/` matching these specifications:

| Asset Key | Target File | Module | Required Pivot & Scale |
|---|---|---|---|
| `hotel_tower_hero` | `public/models/hotel_tower.glb` | Module 1 (Hotel) | Bottom-center `(0,0,0)`, footprint `8m x 8m`, height `18–26m` |
| `city_sedan_prop` | `public/models/city_vehicle.glb` | Module 1 (Hotel) | Bottom-center, facing `+Z`, length `2.5m` |
| `stadium_shell` | `public/models/stadium_bowl.glb` | Module 2 (Stadium) | Center `(0,0,0)`, pitch clear span `36m x 24m` |
| `stadium_seat_unit` | `public/models/stadium_seat.glb` | Module 2 (Stadium) | Bottom-center, width `0.55m`, separate cushion material slot |
| `express_train_head` | `public/models/express_train.glb` | Module 3 (Train) | Rail top at `Y=0.24`, gauge `1.7m`, length `10m` |
| `coach_recliner_seat` | `public/models/coach_seat.glb` | Module 3 (Train) | Bottom-center, width `0.58m`, height `1.3m` |

## Licensing Note
All bundled imagery in `src/assets/images/` was generated specifically for this application; no copyrighted third-party brand assets are used.
