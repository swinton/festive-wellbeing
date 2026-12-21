FROM ollama/ollama:0.40.25 AS weights
ENV OLLAMA_MODELS=/models OLLAMA_HOST=127.0.0.1:11434
RUN set -eu; ollama serve & pid=$!; \
    for i in $(seq 1 30); do ollama list && break; sleep 1; done; \
    ollama pull qwen3-vl:2b-instruct; \
    ollama list | grep 'afc393e3572c'; kill "$pid"

FROM ollama/ollama:0.40.25
COPY --from=weights /models /models
ENV OLLAMA_MODELS=/models OLLAMA_HOST=0.0.0.0:11434 OLLAMA_NUM_PARALLEL=1 OLLAMA_MAX_QUEUE=1 OLLAMA_NO_CLOUD=1
ENV LLAMA_ARG_IMAGE_MIN_TOKENS=64 LLAMA_ARG_IMAGE_MAX_TOKENS=144
EXPOSE 11434
ENTRYPOINT ["/bin/ollama"]
CMD ["serve"]
