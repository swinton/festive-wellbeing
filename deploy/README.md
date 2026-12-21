# Release runbook

**Hold for model validation and spending approval.** Review the [benchmark gates](../benchmark/README.md) on Lobot first. A failed baseline means keep the optional portal offline. Never substitute example grades for live grading.

## Container rehearsal

With Docker available, run from the repository root on a clean test host. The build downloads the pinned model, checks its digest prefix and copies only weights into the inference image. Allow several GB of disk and a network connection.

```sh
docker build -t centre-web .
docker build -f deploy/ollama.Dockerfile -t centre-model .
docker network create centre-test
docker run -d --name festive-ollama --network centre-test --cpus=2 --memory=8g centre-model
docker run -d --name festive-web --network centre-test --memory=512m -p 127.0.0.1:3000:3000 -e OLLAMA_HOSTPORT=festive-ollama:11434 centre-web
node deploy/check.js http://127.0.0.1:3000
docker stats --no-stream festive-web festive-ollama
docker rm -f festive-web festive-ollama
docker network rm centre-test
```

## Render

After explicit approval, review the [Blueprint](../render.yaml) in Render against the intended commit. Both services use Oregon. Only web has public ingress. Keep the private network restricted to trusted services. Never expose 11434 or enable debug payload logging. Automatic deploys are off. Verify the proxy supplies the correct client IP for the one trusted hop. No disk or database is required.

Estimated monthly compute from [Render pricing](https://render.com/pricing) is $7 for 0.5 CPU / 512 MB web and $135 for 2 CPU / 8 GB inference, $142 combined before extras. Check rates, quotas, build minutes and bandwidth before approval. This is a conservative trial size for weights, vision processing and context. Try 2 CPU / 4 GB ($85) only if measured peak leaves at least 25% free. Choose the cheapest tested size passing all gates. Seek fresh approval before increasing spend.

Wait for private TCP readiness and public GET /health. Run `node deploy/check.js https://YOUR-VERIFIED-HOST` from this checkout. The first ideal submission warms the model. Record cold and warm latency, check blank and unrelated responses, then run the full benchmark from a trusted private network shell with dependencies and fixtures using OLLAMA_URL set to the private HTTP origin. Compare p95 and peak Render memory with Lobot. Check web memory under a large synthetic image. Liveness alone cannot certify inference. On failures suspend public access and revert to the last verified pair of images or remain offline.

## Christmas handoff

On a real phone over mobile data, verify TLS, the AI and privacy notice before submission, preview, retake, upload, grade breakdown and an unclear submission. Go offline for a retry, reconnect and repeat. Use synthetic artwork. Record the tested URL, date, device, commit and results privately.

Only after successful live checks, prepare an A7 ivory slip with the sage sunrise from the site, Centre name, human-readable verified URL and a high-contrast QR with a four-module quiet zone. Include “Participation is voluntary. Satisfaction is anticipated.” Test the printed code on a second phone. Deliver alongside the sealed envelope. No personalisation or private card text. Christmas proceeds regardless.

After Christmas remove the slip and links, suspend web then inference, disable Blueprint syncing, delete both services and any residual paid resources, and verify billing has stopped. Retain only synthetic evaluation reports.
