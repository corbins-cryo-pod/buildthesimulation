# Crystal Palace exterior: habitat composition

The exterior is a three-dimensional landscape, not a set of images attached
to the glass. The four original center-of-room panorama studies inform how
the landscape reads from the floor and from the balcony. The meshes are
visible from other angles and have binocular depth.

| Direction | View through the glazing |
| --- | --- |
| North / northwest | Close rising bank, big exposed roots and cool rock shelves beneath the umbrella-tree crown. Keep the north falls legible beside the tree, with the lower pool still visible without using an overhead camera. |
| East | Distinct branch-mounted epiphytes, behind rather than on the glass. Layer the low planting behind the door approach. |
| South / southeast | A clear path and a mix of fan/feather palm silhouettes, with the broad ravine descending in depth instead of a wall of foreground greenery. |
| West / southwest | Lianas and fenestrated leaves beside the original rill, with composition and loose leaf litter tied to the slope rather than the camera. |

Corbin's original north and southeast sections specify an uphill toe about
12 ft beyond the glass and a broad descent extending approximately 245 ft
beyond the glazing. These are composition references, not surveyed terrain.
The implementation keeps the existing ridge and valley GLB, watercourses,
four door landings, navigation, sun and moon, and interior. New plants and
rock accents query the same world-space ground in both detail modes.

The seven southern palms are bottle, Mexican blue, foxtail, Cuban royal,
ruffled fan, triangle and Bismarck. The northwest canopy is Australian
umbrella tree (*Schefflera actinophylla*), replacing the banyan as the focal
silhouette rather than changing the whole established forest.

## Full perimeter planting

The second pass fills the gaps between those focal habitats, from the glass
to the outside edge of the landscape. For near views, staggered fern, ginger,
prayer-plant and creeping-vine drifts follow the banks, with weathered fallen
wood and small colonies of bracket fungi. Laurel-like crowns, banana fans and
cycad forms break up the middle distance. Behind them, separate stands on
the basin floor, shoulders and outer ridge put actual canopy into the gaps
formerly occupied by the backdrop. These are modeled growth forms, not a
claim that the location represents a particular wild plant community.

The scene does not get equally thick everywhere. Lower growth leaves the
split falls readable, and lower downhill crowns preserve depth and a small
opening toward the sky from the balcony. The four door aprons remain clear.
Optical reserves apply at the feature's actual height and depth rather than
cutting permanent straight gaps in the landscape. Lightweight retains each
stratum; detailed adds planting and leaf detail without changing the camera
stops, terrain, or architectural layout.

## Uphill and downhill relief

Five broken earth and basalt shoulders accent the close rising northwest
bank. They reuse the survey mesh's soil texture and preserve the existing
waterfalls. Tree ferns, cycads and elephant ears occupy higher damp pockets;
short spreading foliage follows the downhill grade. Three shoulder depths
on the far side use separate, descending ledges and framing trees.

The southeast opening relocates three complete legacy canopy cards to
plantable shoulders and selectively removes lower leaf blades from the
detailed fronds. The foreground stays dense at either side; the central
opening shows the descent. In Lightweight, two north-facing tree cards now
end at the soil instead of projecting a flat root edge over the slope.
Use **North landing · uphill bank** and **Balcony · ravine lookout** to compare
the two directions. The original viewpoint IDs and room are unchanged.

## Garden paths

Walk through any of the four existing doors onto the connected outdoor
promenade. In **Location → Garden paths**, **Cascade terrace** brings you to
the uphill side next to the falls, and **Ravine garden** follows the graded
descent. The rill and glass garden are additional stops. The boardwalk and
ramps use the same walkable geometry in desktop and WebXR. The surrounding
banks, water and greenhouse walls are not teleport shortcuts.

## Review in the Palace

1. From the normal entry, open **Exterior viewpoints**. Visit **North landing ·
   umbrella ridge**, **East landing · branch garden**, **South landing · seven
   palms**, and **West landing · rill grove**. A short walk should reveal more
   parallax in the close planting than in the background canopy. The planted
   areas frame the approaches without blocking them.
2. Select **Balcony · waterfall** and inspect the tree and falls. Then select
   **Balcony · downhill canopy** and compare the descent and sky aperture.
3. In **Lighting & weather**, try daylight and night. The plants should belong
   to the same lighting as the landscape; all existing environmental controls
   and shadow behavior should still work.
4. Repeat basic entry with **Lightweight** detail and open **Design Atlas** to
   check the laboratory itself. In a physical Quest, separately check camera
   comfort and frame pacing during a walk past the glazing. Desktop rendering,
   engine budgets, and software XR do not measure physical-headset performance.

Private source paintings, the reference workbook and the Blender assembly are
not shipped with the web build.

## Automated checks

Run `node --test tests/crystal-palace-exterior.test.mjs tests/exterior-*.mjs`
to test the procedural meshes and both existing transport tiers. These checks
cover actual source-terrain heights and dry anchors, clearance at the doors,
the balcony's cascade sightline, new strata in all eight 45-degree sectors,
reproducible detail tiers and bounded triangle counts without new shadow
casters. The geometry budget is not a headset frame-rate claim.
