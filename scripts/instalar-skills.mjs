#!/usr/bin/env node
// Reinstala o ACTUALIZA el stack de skills del Resumen ISCAMEN 2026.
// Normalmente no hace falta: las skills ya vienen en .claude/skills/.
// Usalo solo si querés bajar las versiones más nuevas.
// Uso (desde la raíz del proyecto): node scripts/instalar-skills.mjs
// Windows, macOS y Linux. Requiere Node 18+ y conexión a internet.

import { spawnSync } from "node:child_process";

// Un comando por repositorio, con todas sus skills juntas.
const STACK = {
  "anthropics/skills": ["frontend-design"],
  "pbakaus/impeccable": ["impeccable"],
  "vercel-labs/agent-skills": ["web-design-guidelines"],
  "greensock/gsap-skills": ["gsap-core", "gsap-timeline", "gsap-plugins", "gsap-performance"],
  "emilkowalski/skills": ["animate", "review-animations", "improve-animations"],
  "secondsky/claude-skills": ["image-optimization"],
  "digitalsamba/claude-code-video-toolkit": ["ffmpeg"],
};

const esWindows = process.platform === "win32";
const fallos = [];

for (const [repo, skills] of Object.entries(STACK)) {
  console.log(`\n→ ${repo}: ${skills.join(", ")}`);
  const args = ["-y", "skills", "add", repo, ...skills.flatMap((s) => ["-s", s]), "-a", "claude-code", "-y", "--copy"];
  const r = spawnSync("npx", args, { stdio: "inherit", shell: esWindows });
  if (r.status !== 0) fallos.push(repo);
}

console.log(fallos.length ? `\n✖ Fallaron: ${fallos.join(", ")}` : "\n✔ Las 12 skills quedaron actualizadas en .claude/skills");
console.log("Reiniciá Claude Code para que tome los cambios.\n");
