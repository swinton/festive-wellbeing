# Release runbook

Use the existing services in Festive Wellbeing → Production. Both were created directly with the Render CLI. The Blueprint documents the intended configuration. Do not create a second pair of services. Review the [benchmark gates](../benchmark/README.md) before releasing changes. Never substitute example grades for live grading.

## Container rehearsal

With Docker available, run from the repository root on a clean test host. The build downloads the pinned model, checks its digest prefix and copies only weights into the inference image. Allow several GB of disk and a network connection.

```sh
docker build -t centre-web .
docker build -f deploy/Dockerfile -t centre-model .
docker network create centre-test
docker run -d --name festive-ollama --network centre-test --cpus=2 --memory=8g centre-model
docker run -d --name festive-web --network centre-test --memory=512m -p 127.0.0.1:3000:3000 -e OLLAMA_HOSTPORT=festive-ollama:11434 centre-web
node deploy/check.js http://127.0.0.1:3000
docker stats --no-stream festive-web festive-ollama
docker rm -f festive-web festive-ollama
docker network rm centre-test
```

## Render

Validate the [Blueprint](../render.yaml) with `render blueprints validate ./render.yaml`. Both services use Oregon. Only web has public ingress. Keep the private network restricted to trusted services. Never expose 11434 or enable debug payload logging. Automatic deploys are off. Verify the proxy supplies the correct client IP for the one trusted hop. No disk or database is required.

Estimated monthly compute from [Render pricing](https://render.com/pricing) is $7 for 0.5 CPU / 512 MB web and $85 for 2 CPU / 4 GB inference, $92 combined before extras. Check rates, job usage, build minutes and bandwidth in billing. The private origin is festive-ollama:11434. Use the actual listening port even if the service listing shows 10000.

### Rollout and rollback

Confirm the workspace and environment first. Both services must share the same project and region. Before changing inference enable maintenance on the web service. Deploy the intended commit to private inference and web, wait for both to go live, then use a one-off job on web to reach the private origin.

```sh
render workspace current -o json
render services -e "$ENVIRONMENT_ID" -o text
render services update "$WEB" --maintenance-mode=true --confirm -o text
render deploys create "$PRIVATE" --commit "$SHA" --wait --confirm -o text
render deploys create "$WEB" --commit "$SHA" --wait --confirm -o text
render jobs create "$WEB" --start-command 'node benchmark/run.js' --confirm -o json
render logs -r "$JOB" --tail -o text
```

Check job exit, score metrics, p95, repeatability and Render memory headroom. The one-off filesystem is temporary. Retain summary logs separately. On failure keep maintenance enabled and redeploy the previous verified SHA to both services. On success disable maintenance and test immediately. Repeat after any rollback. A healthy process alone cannot certify inference.

```sh
render services update "$WEB" --maintenance-mode=false --confirm -o text
node deploy/check.js "$ORIGIN"
node deploy/mobile.js "$ORIGIN"
node node_modules/playwright-core/cli.js install webkit
node deploy/mobile.js "$ORIGIN" webkit
node deploy/large.js "$ORIGIN"
```

The mobile checks emulate a Pixel 7 in desktop Chrome and an iPhone 13 in WebKit. They check privacy, retry, retake and insufficient evidence. The final probe submits a 23.6 MP JPEG. Only synthetic images are submitted.

## Release verification

[Live service](https://festive-centre.onrender.com) · [A7 supplement](centre-slip.pdf) · [Benchmark](../benchmark/evaluation.md)

Verified over public HTTPS on 21 December 2026 UTC. Health reported Ollama and the site returned HTTP 200 with no-store. The ideal tree received A in 13.1 s, loose crayons received insufficient evidence in 19.4 s and a clear blank tree received F in 14.9 s. Chrome and WebKit mobile emulation passed the upload, retry, retake, privacy and results checks. The 4920 × 4792 synthetic JPEG probe received A in 14.8 s. All 29 local tests and the two-width mock smoke suite passed. The single-page PDF was rasterised and its QR decoded back to the exact HTTPS origin.

## Christmas handoff

On a real phone over mobile data, verify TLS, the AI and privacy notice before submission, preview, retake, upload, grade breakdown and an unclear submission. Go offline for a retry, reconnect and repeat. Use synthetic artwork. Record the tested URL, date, device, commit and results privately.

Print the A7 supplement at actual size. Keep its white QR margin clear. Test the printed code on a second phone and deliver alongside the sealed envelope. Physical scanning, real mobile data and a genuine hand-coloured card remain unverified. Christmas proceeds regardless.

After Christmas remove the slip and links, suspend web then inference, disable Blueprint syncing, delete both services and any residual paid resources, and verify billing has stopped. Retain only synthetic evaluation reports.
