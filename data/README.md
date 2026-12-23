# The track and city model

Map data © OpenStreetMap contributors. The derived map database in [city.json](city.json) is made available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [OpenStreetMap copyright and attribution](https://www.openstreetmap.org/copyright). The game, graphics and driver logic are separate from that database.

The route follows the ways in [relation 1959009](https://www.openstreetmap.org/relation/1959009), with the leads to the two turntables. The build uses UTM 10N rotated into Powell Street’s frame. In this coordinate system Market is at the origin, x points across the line to the right and forward is negative z. Track coordinates are centimetres, terrain and building dimensions are decimetres, distances along the route are metres. Buildings start with OSM id (negative for a multipolygon relation), distance along route, distance from route, height, floor count and style index, followed by the polygon coordinate pairs.

We matched 759 gaps in the OSM heights against [DataSF Building Footprints](https://data.sf.gov/d/ynuv-fyni) by overlapping area. For the remaining buildings, 1,590 heights come from OSM tags, 57 from floor counts and 19 are estimates. Roof ornament, colours, windows, individual shops and interior lights are procedural. Street elevation samples use [Mapzen Terrain Tiles](https://www.mapzen.com/blog/terrain-tile-service/), including USGS elevation data. The two named steep grades and flat intersections are modelled explicitly. This is a game interpretation of the route.

## Optional map regeneration

The shipped source already contains the processed database. A full regeneration requires Python 3.12, numpy, Pillow, requests, shapely 2.1 or newer and pyproj, and internet access to the public geographic sources. From this project run `python3 scripts/fetch-map.py` once, then `OPENBLAS_NUM_THREADS=1 python3 scripts/bake-map.py`. The normal game build only reads the local data files. Do not repeatedly fetch the public extracts.

The [bay sample table](bay.json) contains decimetre shoreline and roof rings for Alcatraz from OpenStreetMap and four quantised relief grids. Each grid stores x origin, z origin, sample spacing, width, height and elevation samples in metres. The source script is `scripts/landmark-samples.py` and shares the route projection and map cache. The prison and lighthouse use the mapped locations. Distant tower details, architecture, water colour, vegetation and light are illustrative.

For the separately mapped tower components over low podiums, run `python3 scripts/tower-parts.py` after regenerating the main database. These records share the building record format in the `upperParts` field. The harbour structures, trees and lamp positions are a visual interpretation of the surveyed coastline and streets.

The lower-detail streets visible beyond the immediate corridor, especially toward Telegraph Hill, use approximate roof envelopes from the cached DataSF extracts. An additional strip covers the Financial District in the view along California Street. The combined backdrop has 5,849 measured building envelopes. Run `python3 scripts/backdrop.py` to regenerate `backdrop.json`. Records are the local x, z, width, depth and height, rounded to metres. Only the bounding volume is used at this distance.

The nominal position and height of the Coit Tower model agree with the [Structural Engineers Association of Northern California inventory](https://legacy.seaonc.org/structure/coit-tower/). Its base uses the corresponding local terrain sample.

The grade model keeps a level platform in the intersections and eases between the surveyed block elevations. For the optional 1976 compulsory stops at Jackson/Hyde and Hyde/Beach, the profile uses a level approach extending 7.5 m before the nearside stop and 14 m from the stop to the release paint. These are play distances. The ascent out of Bush and descent out of Lombard retain the specified +17% and −21% peaks.

The walkable spans in `walks.json` are calculated with `node scripts/walking-routes.mjs` using the same building polygons and street furniture as the game. Entries contain the starting block number, beginning and end stationing in metres and a signed offset from the kerb in centimetres. The sign identifies the side of the track.

The expanded Alcatraz mesh and scenery use `scripts/island.py` after the bay grid has been built. With the same OSM extract in `work/map/alcatraz.xml`, run `python3 scripts/island.py` followed by `node scripts/pack-surfaces.mjs island=1152x1024`. This generates a 2 m relief mesh and 0.5 m surface grid with baked sun shadows. The shoreline, building rings, paths and retaining walls use the map. Cliffs, vegetated areas and roof heights are local approximations.

The northern approach uses `python3 scripts/horizon.py` followed by `node scripts/pack-surfaces.mjs marin=2304x1536`. This step loads Mapzen elevation tiles at zoom 14 through the same build cache and the OpenStreetMap extract for Angel Island. The terrain is reprojected to the route frame at 5 m, with 20 m vertices including estimated vegetation height. Its map contains the island's perimeter roads and paths. The hillside colour, canopies, roof styles and shadows are illustrative. The three surveys are independent after the initial `landmark-samples.py` pass.

To rebuild the harbour footprint, run `python3 scripts/quays.py` after the surveys above. The source is the cached Aquatic Park OSM extract, including Municipal Pier, Hyde Street Pier, Piers 45 and 47, Fisherman’s Wharf breakwater and the floating slips. The small craft, double-ended ferry and tall ship are illustrative. The vessels use procedural berth assignments. They do not represent the operating status of any vessel or facility.

Run `node scripts/basin.mjs` followed by `node scripts/pack-surfaces.mjs basin=1728x896` after a change in the static marina or coast. The first command draws the harbour geometry into a small four-channel raster of occlusion, height and brightness. The maps are optional during gameplay.

Run `python3 scripts/strait.py` to register the two main tower sections from the local OSM survey. The [Golden Gate Bridge District’s design statistics](https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/) informed the cable spacing, suspender count, span and vertical clearance. Smaller pieces including the approach trusses and Fort Point are artistic approximations. The Gate is scenery outside the drivable route.

After the bridge run `python3 scripts/west.py` and `node scripts/pack-surfaces.mjs west=1728x480 cove=768x768`. The southern approach uses Terrarium DEM samples and OSM ways from the Presidio, Crissy Field and Black Point, including the Fort Mason roofs, walks, woods and coastline. The relief map resolves the southern shore at 4 m and Black Point at 1 m. The tree placements derive from land cover within the wood polygons. They are illustrative.

The latest harbour uses `python3 scripts/salt.py`, `node scripts/docklight.mjs` and `node scripts/basin.mjs` followed by `node scripts/pack-surfaces.mjs salt=1024 docklight=256x242 basin=1728x896`. The light bake prints the actual docklight dimensions. Use that size when changes to the geometry alter the number of vertices. It casts rays from three sun angles and twelve ambient directions. `tests/docklight.mjs` checks the versioned data against the live geometry, including positions within individual berths.

## Chestnut Street

The two tall blocks west of Hyde use the outlines, heights and floor counts of [1000 Chestnut](https://www.openstreetmap.org/way/262741028) and [1080 Chestnut](https://www.openstreetmap.org/way/262741037). The corner windows, entrance and terrace patterns are modeled in code, guided by the [owner’s exterior view](https://www.trinitysf.com/property-spotlight-1000-chestnut/). The 2012 [view toward the island](https://commons.wikimedia.org/wiki/File:3_Cable_Car_on_Hyde_St_with_Alcatraz,_SF,_CA,_jjron_25.03.2012.jpg) was useful for checking the sightline. The distributed build uses no photographic pixels from these references.

## Pioneer Park

Run `PYTHONPATH=work/map-deps:scripts python3 scripts/pioneer.py` and `node scripts/pack-surfaces.mjs pioneer=576`. The source map and terrain readers also serve the other bay surveys. The [park perimeter](https://www.openstreetmap.org/way/224941774) and [base plan](https://www.openstreetmap.org/way/28824850) are from OpenStreetMap contributors. The [Rec and Parks brochure](https://sfrecpark.org/DocumentCenter/View/7387/CoitTowerBrochure_V5?bidId=) gives the 212 ft height and 18 in reduction in shaft diameter. The ornamental detail and arch proportions are interpretations. Of the 465 houses and commercial roofs in the patch, 289 have OSM heights, 126 use municipal survey heights, and 50 are estimates. Trees are placed from paths and land cover. No source imagery is shipped.

## Outlying streets

After the prior bay surveys, run `python3 scripts/town.py` and `node scripts/pack-surfaces.mjs town=1664x1696`. This replaces the earlier bounding box export in `backdrop.py`. The source is the city's [street centreline inventory](https://data.sf.gov/d/3psu-pn9h), filtered for active segments, with the [2016 municipal building survey](https://data.sf.gov/d/ynuv-fyni). Land heights use the same Mapzen Terrarium samples as the northern hills. Streets and building edges are simplified, and the texture represents shadows at the game's sun angle. Survey lines are two-dimensional and do not affect cable-car physics.

## Downtown skyline

Run `PYTHONPATH=work/map-deps:scripts python3 scripts/skyline.py` after `town.py`, then `python3 scripts/curtain.py` and `node scripts/pack-surfaces.mjs curtain=1024`. The exporter reads the OpenStreetMap building outlines, height tags and floor counts from four patches of the city. It removes overlapping DataSF rings and records the remaining profiles in `bay.json`. The ground uses the same Mapzen samples as the street grid. Where only storeys were recorded, height is estimated. The modeller uses a tapered concrete body and exposed truss for the [Transamerica Pyramid](https://legacy.seaonc.org/structure/transamerica-pyramid/), a curved envelope and crown on [Salesforce Tower](https://salesforcetower.com/about/), bronze bays and granite at [555 California](https://www.som.com/projects/555-california-street/) and diagonal bracing on [181 Fremont](https://www.structuremag.org/article/181-fremont/). All room lights and surface maps are generated for the game.

## East from Telegraph Hill

Run `PYTHONPATH=work/map-deps:scripts python3 scripts/estuary.py` after the downtown survey. Then run `node scripts/pack-surfaces.mjs estuary=992x1664 oakland=576x1024`. The 2 m island grid and 40 m regional grid interpolate the Mapzen terrain data at zoom levels 14 and 11. The 241 island building envelopes, road alignment, shoreline and five tower sites come from OpenStreetMap. Two towers tagged as buildings are excluded from the envelopes. The [Metropolitan Transportation Commission's bridge guide](https://mtc.ca.gov/operations/programs-projects/bridges/san-francisco-oakland-bay-bridge) and [east tower elevation](https://files.mtc.ca.gov/library/pub/non/47654_19.pdf#page=2) inform the interpretation of the two suspension systems. The small piers, cable profiles, steel trusses and sun projection are visual approximations.

## Building shadows

After changing the surveyed massing, run `node scripts/sunmap.mjs` and `node scripts/pack-surfaces.mjs sunmap=3584x1792`. This is an orthographic projection of the buildings at the golden-hour light angle. Each texel contains the elevations of four neighbors. The two renderer implementations compare the receiver to those heights separately, then interpolate shadow coverage. `node tests/sunmap.mjs` checks this projection against direct intersections along the route. The far terrain texture has its own lighting. Fog ignores the projection.

## Broadway and the roof survey

The split west approach follows the [tunnel on OpenStreetMap](https://www.openstreetmap.org/way/8921175), the [second bore](https://www.openstreetmap.org/way/26938250), the two [retaining](https://www.openstreetmap.org/way/199022616) [walls](https://www.openstreetmap.org/way/199022617) and the [park](https://www.openstreetmap.org/way/72024278). The game places the west mouth 54.31 m from the Powell–Hyde track centre and approximates the arch profile, ramps, railing and lights. Cross traffic uses the upper street. The lower carriageway is scenery. `node tests/broadway.mjs` checks the two levels against the drawn geometry.

`src/roofs.js` fits procedural roof details to the existing building rings. The footprint and the base roof height follow the local map data. The material, skylight and equipment choices are artistic interpretations. `node tests/roofs.mjs` verifies tray clearances against the original survey ring and checks the texture atlas limits.

## Pacific Heights and the view west

After the outer-city bake, run `PYTHONPATH=work/map-deps:scripts OPENBLAS_NUM_THREADS=1 python3 scripts/pacific.py`, then `node scripts/pack-surfaces.mjs pacific=1152x704`. The western tiles use the [street centreline inventory](https://data.sf.gov/d/3psu-pn9h), the [2016 municipal building survey](https://data.sf.gov/d/ynuv-fyni), the same Terrarium elevation cache as the northern shore and the city’s [street tree inventory](https://data.sf.gov/d/tkzw-k3nq) under its [public domain dedication](https://opendatacommons.org/licenses/pddl/1-0/). The first three sources establish the grades, light and distant roofs. For the distant roofs the mesh uses oriented rectangles reduced in area to approximate the original outlines. The 10,690 trees retain rounded locations but have estimated species silhouettes and heights. Smaller trees thin out toward the horizon. The road markings and parked cars are illustrative. These new records do not change the detailed buildings or foliage in the driver’s immediate view.

### Broadway west of Larkin

The outer road follows the top of the overlapping city surveys. Sample that surface every two metres and fit a continuous road over the gaps at the survey edges. Both moving and parked traffic use the same triangle samples. Shift the surveyed street trees that fall on the pavement to the adjacent footpath or planted median. The open parcel by Larkin is [Helen Wills Playground](https://www.sfrecpark.org/facilities/facility/details/Helen-Wills-Playground-244). Its courts, clubhouse and boardwalk are an interpretation of the city recreation department’s description. The site layout is approximate.

### Residential roof forms and tree lines

Run `python3 scripts/windbreak.py` after building the Pacific Heights layer. This uses the uncompressed colour sheet to place groups of trees over green terrain away from roads and roofs. These are additional scenic plantings. They have a separate count from the city tree census. The eleven blocks of Lombard west of Van Ness follow the [DataSF street centrelines](https://data.sf.gov/d/3psu-pn9h). The dormers, hips, gables and bay projections use the narrow lots and their orientations. Individual roof styles are artistic inferences. Run `node scripts/sunmap.mjs` after any geometry change and `node scripts/pack-surfaces.mjs sunmap=3584x1792` to refresh wall shadows.

## George Sterling Park

The park outline, fences, tennis courts, practice area, basketball court, paths and hedge outlines in [the survey](../src/sterling-survey.js) are a decimetre extract of OpenStreetMap data under the same ODbL licence. [The extractor](../scripts/sterling.py) reads the saved Hyde Street survey. [SF Recreation and Parks](https://sfrecpark.org/facilities/facility/details/alicemarblecourts-324) confirms the court layout and practice wall. Terrace elevation, fences, colours, vegetation and the sloped ground connecting to the surrounding streets are an interpretation.

## Signal inventory for Red Ahead

The four active stop lines use surveyed crossing nodes. Each record in [the signal inventory](signal-nodes.json) includes the original coordinates, a node tagged `highway=traffic_signals`, an example way from each intersecting street, and the traffic direction from the cross-street ways. The node must belong to both named streets. Run `python3 scripts/verify-signals.py` to compare the inventory with the Powell and Russian Hill XML extracts used by the city bake. The same command runs offline against the surveyed nodes and ways in the [Powell](signals/powell.osm) and [Hyde](signals/russian.osm) subsets in this package. Use `--extract` to rebuild them from the original XML. The city model and this inventory use © OpenStreetMap contributors under the [Open Database License](https://www.openstreetmap.org/copyright).

The crossings used are [Powell and Geary](https://www.openstreetmap.org/node/552853360), [Powell and Post](https://www.openstreetmap.org/node/6988532585), [Powell and Sutter](https://www.openstreetmap.org/node/65303544) and [Hyde and Vallejo](https://www.openstreetmap.org/node/65299391). In the simulation the front of the car stops five metres before crossing centre, inside the flat part of the junction. The paint placement, light durations and movements of the cross traffic are for training in the game.
