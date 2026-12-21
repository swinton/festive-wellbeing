# The Centre for Festive Wellbeing

*We have taken the uncertainty out of joy.*

Established 2026 · Serving humanity

[Visit the Centre](https://festive-centre.onrender.com) · [Print the A7 supplement](deploy/centre-slip.pdf) · [Read the evaluation](benchmark/evaluation.md)

## Welcome

Your festive experience has been carefully designed for your enjoyment. Five optimal colours have been selected on your behalf. The Centre looks forward to acknowledging your achievement.

Participation is voluntary. Satisfaction is anticipated.

## The project

**festive-wellbeing** is a small, satirical AI application that assesses a photograph of a completed colour-by-number Christmas card and returns a grade, criterion scores and reassuringly paternalistic feedback.

It is an experiment in both self-hosted multimodal inference and autonomous software delivery. The aesthetic is inspired by the benevolent authoritarianism of Aldous Huxley's *Brave New World*: serene institutional optimism, warm ivory, sage green and understated British typography, rather than threats or punishment.

Christmas is unconditional. Machine approval is optional.

## How it works

1. A participant photographs their coloured card using a mobile browser.
2. The web application submits the image to a synchronous verification endpoint.
3. A vision-language model compares the submission with the reference artwork, authorised palette and grading rubric.
4. The application validates the model's structured assessment and calculates the weighted grade deterministically.
5. The Centre delivers its assessment of the participant's festive achievement.

### Canonical assignment artwork

![Uncoloured festive tree with 18 numbered regions](assets/colour-by-number.svg)

The [canonical SVG](assets/colour-by-number.svg) contains the numbered tree geometry extracted from the printed card, without recipient-specific content. Each of its 18 regions has a stable `id` and `data-pigment` attribute. The separate `labels` group can be preserved or hidden during fixture generation. Change individual region fills to produce deterministic test images; ornaments are layered on top of the tree tiers.

### Authorised pigment specification

| Region number | Colour |
| --- | --- |
| 1 | Green |
| 2 | Yellow Green |
| 3 | Yellow |
| 4 | Red |
| 5 | Brown |

No additional colours have been authorised.

### Assessment rubric

| Criterion | Weight |
| --- | ---: |
| Completeness | 35% |
| Region-to-colour mapping | 35% |
| Authorised palette adherence | 20% |
| Craftsmanship | 10% |

Grades: A (90–100), B (80–89), C (70–79), D (60–69), F (below 60), subject to the rounding policy defined in the assessment contract. Insufficient photographic evidence is a separate outcome, not a failing grade.

The combined evaluator should be forgiving about ordinary colouring imperfections and honest about uncertainty. The experience is recreational, not an objective measurement of happiness.

## Architecture

```mermaid
flowchart TD
    A[Mobile browser] -->|POST /verify| B[Public Node.js / Express service]
    B -->|Private HTTP: reference, image, rubric| C[Ollama inference service]
    C -->|Structured assessment| B
    B -->|Validated scores and grade| A
```

- **Local development:** Ollama on an Apple Silicon Mac or another suitable host.
- **Model:** Qwen3-VL 2B Instruct, provisional until benchmarked.
- **Deployment:** Render public web service and private Docker-based inference service.
- **Persistence:** none. No accounts, database, stored photographs, or background queues.
- **Privacy:** bound uploads, avoid logging image payloads, and keep personal photographs, names and private card content out of the public repository.

Qwen checks tree visibility. For aligned photos, the server measures each region against the SVG. For other views, Qwen classifies the subject before its scores can be accepted. Raw model text stays out of the browser. See [evaluation results and limitations](benchmark/evaluation.md) and the [Render runbook](deploy/README.md).

## Development roadmap

The project is intentionally issue-driven. See the delivery notes below for verification status.

| Phase | Issue |
| --- | --- |
| Foundation | [#1 Project charter and minimal architecture](https://github.com/swinton/festive-wellbeing/issues/1) |
| Evaluation | [#2 Grading rubric and assessment contract](https://github.com/swinton/festive-wellbeing/issues/2) |
| Evaluation | [#3 Crayon Compliance Benchmark fixtures](https://github.com/swinton/festive-wellbeing/issues/3) |
| Evaluation | [#4 Benchmark local Ollama inference](https://github.com/swinton/festive-wellbeing/issues/4) |
| Application | [#5 Synchronous verification service](https://github.com/swinton/festive-wellbeing/issues/5) |
| Application | [#6 Mobile web client](https://github.com/swinton/festive-wellbeing/issues/6) |
| Deployment | [#7 Render deployment](https://github.com/swinton/festive-wellbeing/issues/7) |
| Launch | [#8 Supplementary communication](https://github.com/swinton/festive-wellbeing/issues/8) |

## Agentic delivery mission

[#9 — Codex mission: autonomously deliver The Centre for Festive Wellbeing](https://github.com/swinton/festive-wellbeing/issues/9) is the coordinating brief. The lead agent owns planning, delegation (where available), implementation, integration and testing. Work can proceed in parallel once contracts are agreed, with genuine inference validated against deterministic synthetic fixtures before deployment.

The goal is a reproducible, locally runnable, deployment-ready application. Report measured results and outstanding blockers honestly; mocked inference is useful for development but must never be represented as real model performance.

---

*Your satisfaction has been anticipated.*

## Run locally

Use Node 24 LTS and npm at the repository root.

```sh
npm ci
npm test
npm run smoke   # requires Google Chrome
npm start
```

Open http://127.0.0.1:3000 and choose [a synthetic sample](benchmark/fixtures/ideal.png). Mock mode returns the same clearly marked B for every valid upload. Stop with Ctrl-C. For genuine assessments, follow the [Lobot evaluation guide](benchmark/README.md) to install and test Ollama, then run `MODE=ollama npm start`. The default local endpoint is http://127.0.0.1:11434. Set OLLAMA_URL only to a trusted private inference origin. Failures never switch to mock.

```sh
curl -F image=@benchmark/fixtures/ideal.png http://127.0.0.1:3000/verify
```

See [the scoring contract](src/rubric.js), [response shapes](AGENTS.md), [labelled contact sheet](benchmark/fixtures/README.md) and [release runbook](deploy/README.md). Generate cases with `npm run fixtures` and evaluate with `npm run bench`. Scores are rounded half up once after weighting. Model output passes JSON Schema and cross-field checks. Clear blank trees earn zero. Unclear photos receive guidance without a grade.

The server accepts one still JPEG, PNG or WebP of known length up to 8 MiB, at least 128 pixels on each side and at most 25 MP. It auto-orients, strips metadata and fits within 1024 pixels before inference. One request at a time per process, ten attempts per IP per minute, 30 seconds to upload and 120 seconds for inference. A busy service returns 503. The health route reports mode and process liveness only.
