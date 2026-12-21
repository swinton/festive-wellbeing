# Independent manual submission suite

Nine synthetic, full-card submissions generated separately from the primary [Crayon Compliance Benchmark](../fixtures/README.md). Each uses the canonical numbered-tree geometry, with approximate pigment colours, simulated crayon texture, a paper/card layout, and slight rotation. These are not genuine photographs or images of a person.

Use these to exercise the actual mobile upload path or `POST /verify` with the image multipart field. Start with the pinned production-candidate model and rubric; record the initial results before making changes. Keep these separate from prompt tuning and the primary scored benchmark. If used for tuning, they are no longer an independent holdout.

| File | Expected qualitative behaviour |
| --- | --- |
| 01-blank.png | Very low completeness |
| 02-minimal-attempt.png | 2/18 regions filled correctly |
| 03-half-complete.png | 9/18 filled correctly |
| 04-unauthorised-palette.png | Fully filled; 4 regions with unauthorised pigments |
| 05-swapped-greens.png | Fully filled; 8 wrong region mappings, all pigments authorised |
| 06-nearly-complete.png | 17/18 correct; one small omission |
| 07-messy-but-correct.png | All 18 correct; spill affects craftsmanship |
| 08-exemplary.png | All 18 correct; high score expected |
| 09-obscured-evidence.png | Insufficient evidence, not a failing grade |

See [manifest.json](manifest.json) for case annotations and approximate digital palette. These are qualitative expectations rather than calibrated score bands. Cases differ along multiple axes, so the list is not a strict expected overall score ordering. Report criterion-level differences; specifically check that a swapped but authorised colour is not treated as an unauthorised pigment.

No automatic runner or application code is changed by this suite. Real photographs will still be needed to evaluate camera lighting, glare, and wax coverage.
