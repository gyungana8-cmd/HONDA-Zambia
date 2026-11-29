# TWENDE Mufumbwe Passenger Integration Test Plan

## Scope
Validate the Mufumbwe destination directory connection to passenger search, map selection, OSRM road preview, GPS fare estimation and ride-request creation for car and motorcycle services.

## Current implementation references
- `passenger-map.js`: loads `data/twende-mufumbwe-routes.json`, filters destination entries to valid Zambia coordinates, ranks local-name matches, selects map pins and previews a driving-road route.
- `gps-fares.js`: consumes `window.twendeDestinationCoords` when its label matches the booking destination; otherwise it geocodes the text. It requests OSRM `driving` distance and loads active fares from `taxi_fare_settings`.
- `app.js`: creates the canonical `ride_requests` row and stores pickup/destination coordinates, route distance, estimated fare and cash payment method.

## Test cases

| ID | Test | Expected result | Status |
|---|---|---|---|
| MWF-01 | Open passenger app after refreshing the web app/cache | Latest passenger-map script loads without console errors | Not run on device |
| MWF-02 | Search an exact destination that has coordinates, e.g. Boma Rural Health Centre | Local directory result appears and can be selected | Not run on device |
| MWF-03 | Search a partial name, e.g. "Kalongelo" | Matching local result appears | Not run on device |
| MWF-04 | Select a destination with coordinates | Destination pin is shown at the directory coordinate | Not run on device |
| MWF-05 | Search a directory entry without coordinates | It is not selected from the local GPS directory; any external geocoder result must be treated as an independent result | Not run on device |
| MWF-06 | Select a destination while pickup GPS is set | OSRM returns a routable road route, route line is drawn and road distance/time status appears | Not run on device |
| MWF-07 | Open car booking dialog with pickup and selected destination | Fare estimate uses the selected destination coordinates and active car tariff | Not run on device |
| MWF-08 | Open motorcycle booking dialog with same pickup/destination | Fare estimate and booking are checked; confirm motorcycle route suitability separately because current OSRM request uses the `driving` profile | Not run on device |
| MWF-09 | Submit a test booking after reviewing fare | `ride_requests` row contains correct pickup/destination coordinates, route distance, fare, service type and cash payment | Not run on device |
| MWF-10 | Test destination search with network unavailable | Clear error/fallback appears; no stale or fabricated route/fare is shown | Not run on device |

## Safety and release gates
1. Do not mark any destination field-verified until its coordinate pin has been checked at the actual passenger pickup/drop-off point.
2. Do not publish a route distance or travel-time claim unless the routing service returns a valid road route.
3. The current passenger route preview and fare module request the OSRM `driving` profile. This is not a dedicated motorcycle routing profile. Motorcycle road suitability and distance must be validated before treating the motorcycle estimate as operationally authoritative.
4. Do not use straight-line distance as a substitute for road distance.
5. Test with a non-production/test passenger account and clearly identify test ride requests so drivers are not dispatched unintentionally.
6. Record Android model, app build, test date, selected pickup/destination, service type, observed distance/fare and pass/fail result for each device test.

## Current known data limits
- 86 unique destinations are recorded in the directory.
- 25 destination records have coordinate values; 61 do not.
- None of the 86 destination pins is marked field-verified.
- The first Boma-to-Mufumbwe District Hospital route entry still has no coordinate in its destination object. A separate hard-coded hospital search fallback exists in `passenger-map.js`; reconcile it with an authoritative, field-checked hospital pin before release.
