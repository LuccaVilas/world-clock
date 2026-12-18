# Design

`mockup-desktop.png` is the milestone 0 desktop mock-up, rendered with Three.js and a prototype of
the day/night shader. It fixes layout, hierarchy and visual language.

What is real in it:

- Sun and Moon directions for 2026-12-17 21:00 UTC, computed with astronomy-engine. The Moon is lit
  by the real Sun direction, so its phase as seen from the camera is physically consistent.
- Day/night split, twilight and city lights driven by the real subsolar point.
- Country borders from Natural Earth 1:110m.

What is not:

- Distances to the Sun and Moon are compressed so both fit in frame (decision 7.7 B); the product
  shows a visible notice about this.
- Panel numbers are illustrative. Time-zone boundaries arrive in milestone 3.
- Textures are low-resolution stand-ins; the product uses NASA Blue Marble / Black Marble processed
  by `packages/data`.

Visual language: globe first, four thin panels on the edges, Geist for text, Geist Mono with
tabular figures for times, one cool accent for selection and state.
