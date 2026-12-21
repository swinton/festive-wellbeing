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

## Acceptance run after PR #11

The [first local run](../evidence/card-before.jsonl) used the Production profile at f0c283e, with Ollama 0.40.25 and Qwen3-VL 2B Instruct, before registration changes. All nine full cards missed registration and were classified as partial trees. Production also declined 08 and 09. Cropping 08 at x=195, y=336 to 570 × 565 before uploading gave A (100) both locally and in Production.

The original matcher tried the whole canvas and the bounds of all dark pixels. On these pages the latter describes the frame. The fix proposes transforms from connected outlines within the page, then checks the entire numbered reference including the separate star and trunk. It retains the model visibility check. No card text, filenames or fixed crop coordinates enter inference.

The [local regression run](../evidence/card-after.jsonl) used the same model and upload preprocessing. The full card and crop of 08 both returned A (100). Case 09 remained unregistered and Qwen declined it. PR #11 is now regression coverage for registration. Use new independent examples for future blind evaluation.

| Case | Completeness | Mapping | Palette | Craftsmanship |
| --- | ---: | ---: | ---: | ---: |
| 01 | 0 | 0 | 0 | 0 |
| 02 | 11 | 100 | 100 | 100 |
| 03 | 50 | 100 | 100 | 100 |
| 04 | 100 | 82 | 82 | 100 |
| 05 | 100 | 55 | 97 | 100 |
| 06 | 94 | 98 | 98 | 100 |
| 07 | 100 | 94 | 94 | 100 |
| 08 | 100 | 100 | 100 | 100 |
| 09 | Insufficient | — | — | — |

The swapped greens mostly retained palette credit while losing mapping credit. Case 07 exposed a limitation in the existing craftsmanship heuristic. The small spills did not trigger a deduction. The registration change leaves this scoring rule unchanged.
