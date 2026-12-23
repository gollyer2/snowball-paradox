# Snowball Paradox • development journal

## Setup

This game has its own folder and Git repository. The Winter GenJam brief calls for a small snowball working with recorded versions of itself. Use 600 integer steps per attempt, replay positions and sensor contact, and isolate simulation from Phaser so the same input routes can run in Node and in the browser. The paintings set the depth and atmosphere. Every surface the player touches is drawn from live simulation geometry.

Verified the Windows amd64 0.4.9 ZIP against the Hypolayer release manifest. Local Pylon commits only. The Codex conversation began one directory above this repository, so check the session attribution before relying on it. No daemon, remote or upload.

## Checkout scope

The initial Pylon setup commit c7c51d0 succeeded in Git but the records lock was denied. Pylon uses the original session checkout. The independent index in .tools/history.git now tracks only this game's files under the snowball-paradox prefix. The parent repository remains on its original branch. Check the staged path list before committing. Use tools/history.ps1 in a dedicated shell. No upload.

## First memory

A solo run falls. Holding left for 55 steps and resting, then rolling right and jumping at 119 clears the first clock. Playback finishes on the original tick. Type checking and the first Node test passed. A limit of six full recordings bounds memory. E simulates neutral input for the remaining ticks.

Checkpoint 0e76c5f linked the real session and two prompts. The installed CLI attempted an automatic network backfill on commit with its default anonymous profile. It timed out and all observed acknowledgement offsets were zero. Server receipt is unknown. Further invocations run in the restricted sandbox with an isolated, signed-out profile, loopback-only hub configuration and no daemon.

## Art direction

Built eight environments with the built-in generator. Chose cool shadows for interactive geometry, a gold-centered crystal for the living snowball and a branch pattern for the echoes. Python generates these original sprites, the six-point crest and foreground evergreens. The screen will use the paintings as depth layers with independent physical scenery.

## Vertical slice

Launched the actual Phaser game in headless Chrome. Keyboard movement reached the diamond. Sealing the path and moving right produced a visible glowing echo, the lit bridge and the open clock. Reviewed the title, duet, pause and settings. The single test level currently gets the finale clock treatment because it is also the last level. Reserve that large clock for the real finale and reduce its opacity. The opening controls need to explain that movement starts time.

## Campaign and route tests

The first automated playthrough found that the third jump in Three Bells was too early and that the Clockwork River lift left without the player. Delayed the jump until the right edge of the terrace. The lift now waits at rest, boards the player and starts its motion relative to the pressure plate. The approach to the first gap is longer. Added an Enter prompt for starting without rolling. All twelve Node tests and the Python path audit pass. Recorded solutions use one to three echoes. No human playtime estimate has been verified.

## Screen review

Automated Chrome walks of the extracted build exposed columns stopping in midair and vertical supports crossing the floor below. Reworked the higher ledges as filigree shelves, extended the river supports, lit the low arches and cached the still geometry. Rewind now reads the outgoing path before reset. Reduced motion skips the reverse path. The final group now drifts into the sunrise while the platforms fade. Encoded all nine full-size painted textures as WebP. Inspected the revised first bridge, bell terraces, four simultaneous balls and closing panorama. Both scripted campaign runs finished after the changes.

## Timing pass

A sweep moved each post-start input by five ticks in either direction. Three cases failed. Late reversal in Three Bells left the ball short of the high exit. In Paradox Garden the ball came to rest two pixels outside bell range. Extended the final terrace and brought the bell closer to its landing. All 88 changes now work independently. Added fifth and sixth choir parts, plus a closing arc on the timed gate. A real-time headless Chrome run measured the game mix and checked muting, slower clock speed, smaller viewports and stored settings.
