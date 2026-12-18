# Santa workshop bench: same prompt, three open models

One prompt, run once per model in [Kilo Desktop](https://kilo.ai/install), each in its own git worktree, with no follow-up messages during the run. The prompt is in [PROMPT.md](PROMPT.md).

**Play them:** https://federicorubiano.github.io/santa-workshop-bench/

| Model | Setting | Run time | Cost in Kilo | Play | Code |
|---|---|---|---|---|---|
| Amazon Ergo | Thinking | 52 min, including one approval wait | $4.56 | [play](https://federicorubiano.github.io/santa-workshop-bench/ergo/) | [ergo/source](ergo/source) |
| Kimi K3.1 Pro | Max | 40 min | $5.28 | [play](https://federicorubiano.github.io/santa-workshop-bench/kimi/) | [kimi](kimi) |
| GLM 5.3 | Max | about 6 h, unattended | $34.71, plus $1.59 for two follow-ups that changed no code | [play](https://federicorubiano.github.io/santa-workshop-bench/glm/) | [glm](glm) |

One run per model is a first look. Ergo offers only a Thinking toggle in Kilo; Kimi and GLM ran at Max.

## What's in each folder
- `ergo/` is Ergo's production build (Vite). Its source is in `ergo/source/`; run it with `npm install && npm run dev`.
- `kimi/` runs as is: `node server.mjs`, then open http://127.0.0.1:4173. Kimi's own verification screenshots are in `kimi/artifacts/`.
- `glm/` runs as is: `node server.js`, then open http://localhost:8123. GLM's own verification screenshots are in `glm/shots/`. On GitHub Pages its `/log` calls go nowhere; that only affects its debug logging.

The code in each folder was written by the model named, unedited. The only change is in `ergo/index.html`: asset paths made relative so the build works under GitHub Pages.

Built by Federico Rubiano.
