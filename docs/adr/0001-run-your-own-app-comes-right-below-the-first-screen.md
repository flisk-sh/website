# 0001. "Run your own app" comes right below the first screen

Status: Accepted (2026-12-27). First change to flisk.sh from [Analytics ADR 0021](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0021-five-points-less-bounce-on-ten-sites.md), whose scores the owner approved.

## Context

Of 320 visits in the 30 days to December 27, 2026, 14:20 UTC, 84% ended after one page. 261 of them began on the home page, and 219 of those saw no other page. The next most opened page, `/docs/`, had 15 visitors.

Half of the 56 measured views of the home page got past its first tenth. The section that asks "Pick where you are starting from" and links to the import guide, the quickstart and the agent setup was the fifth block, below the proof, the three jobs and the try-it window. Most visitors never saw a link to the page made for them.

## Decision

- The section `#paths` moves to the second place, right below the first screen. Its heading is "Run your own app." without "Now", because it no longer follows the demo.
- Everything else keeps its order, words and anchors. The first screen does not change.

## Considered options

- **Put the three choices into the first screen.** Rejected: the first screen asks for one thing, the demo command (DESIGN.md).
- **More links in the first screen.** Rejected for the same reason.
- **Change the German, French and Chinese home pages too.** Not needed: they are other pages, with no such section.

## Consequences

- The proof (contributors, teams, numbers) comes one block later. If fewer people copy the demo command, that is a reason to move it back.
- Goal: 79% or less. Look on the 14th and the 30th day after this is live, against the same length of time before it, and compare the same sources. Look at the visits that begin on `/` in the First pages list too. Write the result here.
