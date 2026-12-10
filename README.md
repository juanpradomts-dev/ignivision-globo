# Ignivision — Fire Hotspot Atlas

Interactive 3D globe of NASA FIRMS fire hotspots (MODIS and VIIRS), by team **JARFYN FIRE** (NASA Space Apps Challenge 2026).

**Live:** https://juanpradomts-dev.github.io/ignivision-globo/ · [English](https://juanpradomts-dev.github.io/ignivision-globo/?lang=en) · [Español](https://juanpradomts-dev.github.io/ignivision-globo/?lang=es)

Switch off a satellite and watch the 20-year record: without Aqua and Terra (MODIS) the series moves to VIIRS and jumps ×5.5 in a single week, although the fire did not change. Ignivision removes that jump with a factor per region and season; in Peru, the 2022–2024 blind test landed at −6.6%, +6.3% and +2.7% of MODIS Aqua.

- Data: NASA FIRMS (MODIS C6.1, VIIRS NOAA-20), week of Nov 8–14, 2026, plus the 2015–2025 monthly MODIS series and Peru's harmonized record. The "Method & sources" button explains what is data, what is an estimate and what is illustrative.
- Built with Three.js 0.170 (MIT, in `vendor/`), no build step. Country names in English from the ISO 3166 table.
- Run locally: `python -m http.server 8798` in this folder, then open http://127.0.0.1:8798.
