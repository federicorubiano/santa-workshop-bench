# Santa’s workshop bench: same prompt, three open models

Three open models got the same prompt in [Kilo Desktop](https://kilo.ai/install?utm_source=github&utm_medium=readme&utm_campaign=evergreen&utm_content=santa-workshop-bench) and built Santa’s workshop from scratch. Each ran once, in its own git worktree, with no follow-up messages during the build. The prompt is in [PROMPT.md](PROMPT.md).

**Play all three in your browser:** https://federicorubiano.github.io/santa-workshop-bench/

| Model | Setting | Play | Code |
|---|---|---|---|
| Amazon Ergo | Thinking | [Play](https://federicorubiano.github.io/santa-workshop-bench/ergo/) | [ergo/source](ergo/source) |
| Kimi K3.1 Pro | Max | [Play](https://federicorubiano.github.io/santa-workshop-bench/kimi/) | [kimi](kimi) |
| GLM 5.3 | Max | [Play](https://federicorubiano.github.io/santa-workshop-bench/glm/) | [glm](glm) |

One run per model is a first look. Ergo offers only a Thinking setting in Kilo; Kimi and GLM ran at Max.

## What’s in each folder
- `ergo/` is Ergo’s production build (Vite). Its source is in `ergo/source/`; run it with `npm install && npm run dev`.
- `kimi/` runs as is: `node server.mjs`, then open http://127.0.0.1:4173. Kimi’s own verification screenshots are in `kimi/artifacts/`.
- `glm/` runs as is: `node server.js`, then open http://localhost:8123. GLM’s own verification screenshots are in `glm/shots/`. On GitHub Pages its `/log` calls go nowhere; that only affects its debug logging.
- `img/` and `blog/` hold the pictures for the landing page and the blog post.

The code in each model’s folder was written by that model and is unedited, with one exception: in `ergo/index.html`, the asset paths are relative so the build loads on GitHub Pages.

## Run your own benchmark
1. Use a git repo with at least one commit (a README is enough). Kilo needs that commit to make worktrees; without it, every model writes into the same folder.
2. Open the repo in Kilo Desktop and start a New worktree session for each model. Run them one at a time, so two builds never use the same local port at once.
3. Paste the same prompt, send no follow-ups, and note the time and cost in each session’s footer.

Built by Federico Rubiano.
