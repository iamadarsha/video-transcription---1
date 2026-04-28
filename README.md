<div align="center">

# OmniVis Video Analyst

### AI Studio prototype for turning educational videos into structured visual transcripts

[![React](https://img.shields.io/badge/React-18-61dafb?style=for-the-badge&logo=react&logoColor=111)](#tech-stack)
[![Vite](https://img.shields.io/badge/Vite-Frontend-646cff?style=for-the-badge&logo=vite&logoColor=fff)](#tech-stack)
[![Gemini](https://img.shields.io/badge/Gemini-Video_Analysis-f59e0b?style=for-the-badge)](#product-surface)

</div>

---

## Recruiter Quick Scan

| Signal | Details |
|---|---|
| Product | Browser-based AI tool that uploads a video and generates an educational report |
| What it demonstrates | Rapid prototyping, Gemini integration, file handling, progress UX, and AI report generation |
| Differentiator | Futuristic terminal-style interface with logs, progress states, markdown export, and contextual chat |
| Stack | React, TypeScript, Vite, Gemini API, Lucide React |

## Product Surface

- Upload a local educational video
- Send the video payload to Gemini for multimodal analysis
- Generate a structured report with title, summary, detailed notes, topics, and steps
- View processing logs in a terminal-style panel
- Ask follow-up questions against the generated video context
- Download the final report as Markdown

## Quick Start

```bash
npm install
echo "GEMINI_API_KEY=your_key" > .env.local
npm run dev
```

## Tech Stack

| Layer | Tooling |
|---|---|
| Frontend | React, TypeScript, Vite |
| AI | Google Gemini API |
| UI | Lucide React, custom futuristic components |
| Export | Browser-side Markdown file generation |

## Status

Prototype. This repo is useful as a compact demonstration of AI Studio-style iteration and multimodal product exploration.
