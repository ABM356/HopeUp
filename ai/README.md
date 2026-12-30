# HOPEUP local AI

Fully offline AI via **Ollama** (model runtime) + **Open WebUI** (chat UI).
Local open-weight models aren't filtered by a cloud provider — that's what makes
them useful for air-gapped labs, analyzing samples you can't send off-box, and
learning without rate limits. They are *assistants for analysis and learning*,
not payload generators.

## Start (already in docker-compose.yml)
```bash
docker compose up -d ollama open-webui
```
- Chat UI: http://localhost:3000
- API:     http://localhost:11434

## Pull models
```bash
docker compose exec ollama ollama pull llama3.1:8b        # general, fast
docker compose exec ollama ollama pull qwen2.5-coder:7b   # coding help
docker compose exec ollama ollama pull nous-hermes2       # instruction-tuned
```
Pick models that fit your RAM/VRAM. 7–8B runs on most laptops; 70B needs a GPU box.

## Agent / framework integration
Ollama speaks an OpenAI-compatible API, so it drops into common agent frameworks:
- LangChain / LlamaIndex: point `base_url` at `http://localhost:11434/v1`.
- Any OpenAI SDK: set `OPENAI_BASE_URL=http://localhost:11434/v1`, any dummy key.

See `assistant-prompts/` for the HOPEUP system prompts (recon helper, log explainer,
code reviewer, study tutor). Keep them scoped to analysis, explanation, and learning.
