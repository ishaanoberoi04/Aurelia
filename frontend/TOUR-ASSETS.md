# Tour imagery

The interiors are illustrative examples from several properties. Each panorama is a separate location. Detail photographs are independent views.

## Poly Haven panoramas (CC0)

- [Hotel Room](https://polyhaven.com/a/hotel_room) — king.webp
- [Relax Inn Seaview Suite](https://polyhaven.com/a/relax_inn_seaview_suite) — suite.webp
- [Lythwood Lounge](https://polyhaven.com/a/lythwood_lounge) — salon.webp

## Additional views under the [Unsplash License](https://unsplash.com/license)

- [Kitchen](https://unsplash.com/photos/modern-kitchen-with-a-stove-and-white-kettle-3NfuAiXr0MQ)
- [Loft](https://unsplash.com/photos/luxurious-modern-living-room-with-large-windows-and-staircase-Ez7fz5mavj0)
- [Terrace](https://unsplash.com/photos/modern-balcony-with-city-view-and-hanging-chair-iqGUN6GIl78)
- [Balcony](https://unsplash.com/photos/a-balcony-with-a-view-of-a-city-at-sunset-wYdQkawjcH8)

The existing tower, restaurant, entrance, and bedroom concept renders are served as WebP files.

## Category and rooftop photographs

The following photographs are used under the [Unsplash License](https://unsplash.com/license). The Crown Penthouse uses the existing panoramic-window bedroom concept render.

- [Atelier King](https://unsplash.com/photos/cozy-hotel-bedroom-with-a-large-bed-and-warm-lighting-TFXCpP5V3Ds)
- [Atelier Deluxe](https://unsplash.com/photos/modern-hotel-bedroom-with-green-headboard-pt3skDb2PLw)
- [Horizon Corner](https://unsplash.com/photos/modern-bedroom-with-a-desk-and-city-view-t8kYx7Xvy0U)
- [Horizon Panoramic](https://unsplash.com/photos/bedroom-with-marble-fireplace-and-sofa-9PHJi57J0qA)
- [Skyline Terrace](https://unsplash.com/photos/elegant-hotel-room-with-a-view-of-the-sea-3gdMevwmb1U)
- [Skyline Executive](https://unsplash.com/photos/modern-living-room-with-city-view-through-window-uXH0I1SDU7o)
- [Sovereign Spa](https://unsplash.com/photos/luxury-hotel-room-with-city-view-and-bathtub-Yo-OcToq2XE)
- [Sovereign Sky](https://unsplash.com/photos/modern-bedroom-with-dark-bed-o7dHj11ZtwA)
- [Cloud Signature](https://unsplash.com/photos/luxurious-bedroom-with-modern-decor-and-large-windows-Xph_EJ-22vE)
- [Rooftop pool](https://unsplash.com/photos/infinity-pool-on-a-rooftop-at-dusk-jeXB6KMJENg)
- [Poolside lounge](https://unsplash.com/photos/infinity-pool-overlooking-city-skyline-at-dusk--RWieW0kJ1E)


## 3D tower, suite and city

The tower, terraces, furnished suite, river island and skyline are original models written as scripts in `pipeline/` and exported from Blender. All floors share one furnished layout. They use these [Poly Haven](https://polyhaven.com) materials and plants, all CC0:

- [american_walnut_veneer](https://polyhaven.com/a/american_walnut_veneer): walnut joinery
- [walnut_veneer_02](https://polyhaven.com/a/walnut_veneer_02): walnut and terrace decking
- [oak_veneer_01](https://polyhaven.com/a/oak_veneer_01): oak detail
- [wool_boucle](https://polyhaven.com/a/wool_boucle): sofa and chairs
- [rough_linen](https://polyhaven.com/a/rough_linen): bed linen and curtains
- [cotton_jersey](https://polyhaven.com/a/cotton_jersey): velvet weave
- [brown_leather](https://polyhaven.com/a/brown_leather): leather
- [white_plaster_02](https://polyhaven.com/a/white_plaster_02): plaster walls
- [smooth_concrete_floor](https://polyhaven.com/a/smooth_concrete_floor): façade stone
- [large_grey_tiles](https://polyhaven.com/a/large_grey_tiles): paving
- [large_sandstone_blocks](https://polyhaven.com/a/large_sandstone_blocks): river walls
- [leafy_grass](https://polyhaven.com/a/leafy_grass): lawns
- [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01): indoor tree, terrace-tree leaves
- [calathea_orbifolia_01](https://polyhaven.com/a/calathea_orbifolia_01): indoor plant
- [shrub_04](https://polyhaven.com/a/shrub_04): shrubs and leaves
- [fern_02](https://polyhaven.com/a/fern_02): ferns
- [ceramic_vase_01](https://polyhaven.com/a/ceramic_vase_01): vase
- [ceramic_vase_02](https://polyhaven.com/a/ceramic_vase_02): vase
- [ceramic_vase_04](https://polyhaven.com/a/ceramic_vase_04): vase
- [wooden_bowl_01](https://polyhaven.com/a/wooden_bowl_01): bowl

Skyline buildings are simplified impressions, not surveyed models.

### Rebuilding the 3D files

Needs Python with the `bpy`, `numpy` and `pillow` packages, plus the Poly Haven sources in one folder (`dl`). `work` is any scratch folder.

1. `python pipeline/textures.py dl work/tex`
2. `python pipeline/suite.py dl work/suite.blend`, then `python pipeline/prep.py work/suite.blend work`
3. `python pipeline/tower.py work/tower.blend work/planting.json`, `python pipeline/city.py work/city.blend`, then `python pipeline/tower_export.py work/tower.blend work/city.blend work`; copy `planting.json` to `public/models/`
4. `python pipeline/foliage.py dl work`
5. `bash pipeline/bake_all.sh python work final` (about 15 minutes), `python pipeline/denoise.py work/lm work/clean`, then `python pipeline/lightmaps.py work/clean public/lightmaps`
6. `node pipeline/compress.mjs work public`
