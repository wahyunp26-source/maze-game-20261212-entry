// Lantern Depths entry builder: copies game/ and screenshots/ into the
// output directory and writes dossier.json via the vendored make.fun
// helper. Node stdlib only, deterministic, read-only-repo friendly.
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync,
  rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function cleanOutputEntries(dir: string): void {
  // Remove only the entries INSIDE the output directory — the directory
  // itself may be a mount point in the grader and must never be removed.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTreeSorted(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  chmodSync(targetDir, 0o755);
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const sourcePath = join(sourceDir, entry);
    const targetPath = join(targetDir, entry);
    if (statSync(sourcePath).isDirectory()) {
      copyTreeSorted(sourcePath, targetPath);
    } else {
      copyFileSync(sourcePath, targetPath);
      chmodSync(targetPath, 0o644);
    }
  }
}

cleanOutputEntries(outputDir);
for (const part of ["game", "screenshots"]) {
  const source = join(repoDir, part);
  if (!existsSync(source)) throw new Error(`missing ${part}/ in entry repo`);
  copyTreeSorted(source, join(outputDir, part));
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
chmodSync(join(outputDir, "dossier.json"), 0o644);
console.log(`Lantern Depths dossier written to ${join(outputDir, "dossier.json")} (${dossier.length} bytes)`);
