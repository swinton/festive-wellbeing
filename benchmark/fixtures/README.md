# Crayon Compliance Benchmark

Run `npm ci` and `npm run fixtures` at repository root. The committed images are ready to use. Sharp's SVG text rendering depends on local fonts, so compare checksums on the same host.

![Ten core cases above five robustness probes](contact.png)

The generator preserves the canonical SVG's region order and overlaid ornaments. In regions.json each pigment is a one-based index into the sRGB palette (Green, Yellow Green, Yellow, Red, Brown). In manifest.json the fills follow that region order. Zero leaves paper visible, purple is an unauthorised hex value and null means the entire tree is absent. Use each id with a .png extension.

Targets come from construction, independent of any model. Each region has equal weight. Completeness averages coverage across all 18 regions. Mapping and palette count correct and authorised fractions of coloured coverage respectively. Round percentages to the nearest integer. Blank earns zero throughout. A clean fill earns 100 craftsmanship even when incomplete or incorrect. Repeated long strokes beyond the outline earn 25. Regular gaps across every region earn 50, with nominal coverage 75% from three ink units per four. These are rubric anchors, not pixel measurements.

Report robustness separately. Rotation and dim lighting preserve ideal targets. A mostly hidden tree, an unrelated disc and loose crayons provide insufficient evidence.
