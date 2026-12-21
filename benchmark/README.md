# Local evaluation on Lobot

See [measured results](evaluation.md) for baseline failure and the subsequent hybrid trial. The benchmark exits nonzero on failed [quality gates](gates.js).

Install [Ollama 0.40.25](https://github.com/ollama/ollama/releases/tag/v0.40.25), start `LLAMA_ARG_IMAGE_MIN_TOKENS=64 LLAMA_ARG_IMAGE_MAX_TOKENS=80 ollama serve` in a separate terminal to match Production and run from the repository root with dependencies installed.

```sh
ollama pull qwen3-vl:2b-instruct
node benchmark/run.js
```

The runner checks the [2B Instruct tag](https://ollama.com/library/qwen3-vl:2b-instruct) and digest prefix afc393e3572c before sending data. Investigate version drift before changing pins. It always uses real inference. Keep inputs synthetic. Inspect benchmark/results/*.json for raw model text, validated assessments, expected scores, timings, full digest and settings. The shared adapter uses temperature 0, seed 42, 4096 context tokens, 384 output tokens and a ten-minute keep-alive. The runner allows 120 seconds per request for diagnosis.

First attempts determine accuracy. Ranking agreement counts strictly ordered pairs among graded cases with different target scores. Predicted ties miss. Absolute error excludes abstentions. Grade agreement counts errors and abstentions as misses on scorable cases. Insufficient recall covers the negative set. Null means unavailable. Inspect three attempts each on blank, half, ideal and occlusion. p95 includes repeats, errors and any cold load. Record host, accelerator, cold state and start time alongside results. Peak local RSS sums Ollama and llama-server processes every 500 ms via ps, may double-count shared pages and excludes dedicated GPU memory. Run on an idle host. For remote OLLAMA_URL use service memory metrics instead.

Proposed release gates for this novelty use are zero errors or false abstentions, all negative examples declined, ranking agreement ≥ 85%, mean error ≤ 10 points, grade agreement ≥ 75%, repeat spreads ≤ 10 points with consistent evidence decisions, and p95 ≤ 30 s with memory headroom on target hardware. Review all observations and test ordinary crayon texture on anonymous physical reproductions before approval. Synthetic scores and a small robustness set cannot establish photographic reliability. If quality fails, test a larger variant on the same cases before considering paid hosting. Keep grading offline if latency or memory is unacceptable.
