# HOPEUP AI Studio — chat, projects, voice, documents

HOPEUP AI Studio is **Open WebUI** (in the docker-compose stack), configured as a
private, ChatGPT/Claude-style workspace that runs on your infrastructure.

Open it: **http://localhost:3000**

## What it gives your users
- **Projects & workspaces** — organize chats, prompts, and knowledge per project.
- **Any model** — switch between all models you've loaded (see `models.md`); connect
  Ollama, LM Studio, or any OpenAI-compatible endpoint.
- **Document chat (RAG)** — upload PDFs/code/notes and chat grounded in them.
- **Voice** — built-in speech-to-text (Whisper) and text-to-speech; talk or type.
- **Chatbots / custom assistants** — save system prompts as reusable assistants
  (use the HOPEUP prompt packs in `ai/assistant-prompts/`).
- **Multi-user** — accounts, roles, and sharing for a team.

## Enable voice (Whisper) in AI Studio
Settings → Audio → set STT engine to **Whisper** (local) and pick a TTS voice.
No audio leaves your server.

## Make the HOPEUP assistants available
In Workspace → Models/Prompts, paste each file from `ai/assistant-prompts/` as a
custom assistant: recon planner, log explainer, report writer, study tutor,
LLM-security tester, and the receptionist.
