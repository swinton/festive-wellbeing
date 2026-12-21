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
