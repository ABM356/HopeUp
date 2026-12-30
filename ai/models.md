# HOPEUP — bring your own AI model

HOPEUP is model-agnostic. On your own hardware you choose the model; nothing is
locked to a vendor. Four ways to plug one in:

## 1. Ollama registry (easiest)
```bash
hopeup ai                      # shows endpoints
ollama pull llama3.1:8b        # or qwen2.5-coder, mistral, phi3, gemma2, nous-hermes2…
```

## 2. Any Hugging Face GGUF
```bash
# Download a .gguf, then register it with a Modelfile:
cat > Modelfile <<MF
FROM ./model-you-downloaded.gguf
PARAMETER temperature 0.7
MF
ollama create my-model -f Modelfile
ollama run my-model
```
Users can load any open-weight model they have the rights to run — including
community fine-tunes — because it runs entirely on their own machine.

## 3. LM Studio / any OpenAI-compatible server
Point HOPEUP at it (LM Studio serves an OpenAI API on :1234):
```bash
export OPENAI_BASE_URL=http://localhost:1234/v1
export OPENAI_API_KEY=lm-studio   # dummy
```
Open WebUI: Settings → Connections → add the OpenAI-compatible URL.

## 4. External API (optional)
Open WebUI also connects to hosted APIs if you add a key in its settings. Keep this
off for air-gapped work.

## Which to pick
- Coding help → `qwen2.5-coder`
- General/reasoning → `llama3.1`, `mistral`, `nous-hermes2`
- Low RAM → `phi3`, `gemma2:2b`
Bigger models need more VRAM; 7–8B runs on most laptops, 70B needs a GPU box.
