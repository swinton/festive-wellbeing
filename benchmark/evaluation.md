# Baseline evaluation · 20 December 2026

**No-go for the original two-image prompt.** The validator rejected all 23 responses. Every response paired insufficient evidence with four zero scores. This violates the requirement that insufficient evidence carry null scores. Even the ideal case described the tree as clearly visible. Removing the consistency check would still leave no useful distinction between blank and ideal.

## Experimental conditions

Hoth, Apple M5 Max with Metal and 36 GiB unified memory. Started cold at 19:40 Central time. The registry rejected the initial Ollama 0.15.6 pull with HTTP 412. The official 0.40.25 macOS CLI archive passed its GitHub release SHA-256 check, and the isolated loopback server pulled qwen3-vl:2b-instruct (Q4_K_M, digest afc393e3572c07db0bc84aa460d928a16c75f3fbb9ca9e0dccc4fbd2dafb573e).

Ran `OLLAMA_URL=http://127.0.0.1:11446 node benchmark/run.js` with the numbered reference first and a synthetic fixture second, temperature 0, seed 42, context 4096 and generation cap 384. Local output file was 1797817213482.json.

| Measure | Observed |
| --- | --- |
| Valid grades on first pass | 0/12 |
| Grade agreement including failures | 0/12 |
| Valid insufficient decisions | 0/3 |
| Ranking agreement and mean absolute score error | Undefined, no graded cases |
| Blank, half, ideal and occlusion | Each failed in all three attempts |
| Cold request | 3,557 ms |
| p95 including failures | 1,247 ms |
| Peak Ollama process RSS | 44,384 KiB, excludes llama-server |

The baseline sampler omitted the separate llama-server worker. Total peak inference memory is unknown for this run. These timings measure rejected responses on Apple Silicon. They cannot predict successful grading latency on Render CPUs. Retain the strict validator and evaluate prompt or model changes on the same cases before release.

## Hybrid follow-up

The [baseline](evidence/baseline.json) motivated a split between visual identification and colour measurement. A boolean alone accepted unrelated objects. A description followed by an explicit subject classification worked better for unregistered photos. Qwen checks visibility on aligned trees. SVG masks measure the attempted coverage, assignment, palette and workmanship when the dark outlines align. With no match the model must identify a whole numbered tree and estimate scores itself. The browser receives only controlled observations because free text sometimes contradicted coverage or ended mid-sentence.

The [warm follow-up](evidence/hybrid.json) ran on the same host and model with JPEG preprocessing matching the service. All 23 requests validated. The 12 gradeable cases matched all expected grades, all 63 ordered pairs agreed, mean absolute error was 0.083 points, and all three negatives were declined. Three attempts each gave blank 0, half 83, ideal 100 and occlusion insufficient. p95 was 938 ms. Sampled peak RSS including llama-server was 2,875,616 KiB.

**Go for a limited synthetic production trial.** These are development-set results for the combined system. All positive fixtures registered, so this does not establish Qwen's independent grading accuracy. An early trial with extra margins caused false abstentions. Added bounding-box alignment and two blurred, off-centre JPEG tests. Perspective, clutter, paper texture and natural crayon marks remain risks. Ask participants to crop tightly and photograph straight on. Do not present scores as authoritative.

## Production tuning

With the default vision budget the first Render request reached the 120 s deadline. Resizing alone left the prompt size nearly constant. The [144-token trial](evidence/compact.json) passed locally but required 52.1 s cold and 25.7–28.4 s warm for the first four Render cases. Both partial trials were cancelled. They cannot establish p95.

For the [production profile](evidence/production-local.json) the model receives 64–80 tokens per image. Aligned images only require a visibility decision. Unregistered photos require a short description and subject class. Only a whole tree proceeds to a second call for scores under the same deadline. The synthetic results on Apple Silicon remained unchanged in quality. Cold latency was 1,053 ms and p95 was 271 ms. Sampled combined RSS was 2,718,448 KiB. Neither local timing nor the synthetic set establishes real-world mobile performance.

Additional local checks used JPEG quality 90 after padding a blurred image with 90, 180, 100 and 75 pixels of beige above, below, left and right respectively. The ideal, half and blank trees earned A, B and F. Crayons were rejected. With a 0.07 horizontal shear all four were rejected, including three false abstentions. The application advises a straight-on retake. These probes do not replace field testing with real card photographs.

## Render decision · 21 December 2026 UTC

The initial complete run on two CPUs and 4 GB matched all grades but missed the latency target with p95 of 33,183 ms. The revised evaluator avoids generating scores when the image fails identification. See the [Render job output](evidence/render.txt) for the successful warm run with web code e6d7434 and private service f99d87e, using the same Ollama version and model digest as the local trial.

| Metric | Render CPU | Local Apple Silicon |
| --- | ---: | ---: |
| Requests / errors | 23 / 0 | 23 / 0 |
| p95 | 21,888 ms | 271 ms |
| Matching grades | 12/12 | 12/12 |
| Ordered pairs | 63/63 | 63/63 |
| Mean absolute error | 0.083 points | 0.083 points |
| Insufficient evidence recognised | 3/3 | 3/3 |

The repeat scores were stable. Render memory metrics sampled at 30-second resolution showed up to 3,018,993,700 bytes on the inference instance through the trial. A 2 GB instance would be too small. The 4 GB instance is the smallest tested passing size. The model was already warm when the final job began. After ten minutes idle the next submission can take longer. This benchmark does not cover simultaneous users or establish accuracy on unregistered photographs.

**Go for optional recreational use** with the stated limitations. If the production distribution changes, retest on independently labelled, anonymous examples. Keep the gift unconditional irrespective of service availability.
