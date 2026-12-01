// PULSEGRID hand-in program (Node 22, standard library only). The game is this
// directory's game/ folder — plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request) — and this
// program hands it in: it copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: the text cap shapes the dossier's bytes; the rest
// refuse an entry the scorer would refuse, so a local run fails loudly here
// instead of on the server.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(refusalText(outDir, caps, err));
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// ---- why buildDossier refused, in plain lines ----

/** Every entry (file or directory) under `dir`, as paths relative to it. */
function walkTree(dir: string): string[] {
  const found: string[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const abs = rel === '' ? dir : join(dir, rel);
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      found.push(path);
      if (entry.isDirectory()) stack.push(path);
    }
  }
  return found;
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

/**
 * The concrete problems in the handed-in directory, each on its own line:
 * caps the tree or a screenshot breaks, files the dossier needs that are
 * missing, and anything that is not a plain file or directory. buildDossier
 * stops at the first refusal it meets; this lists all of them so one local run
 * shows everything to fix.
 */
function listProblems(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory (it holds the static game files, index.html at its root)');
  } else {
    const paths = walkTree(gameDir);
    if (paths.length > caps.game_max_files) {
      problems.push(`game/ has ${fmt(paths.length)} files and directories (max ${fmt(caps.game_max_files)})`);
    }
    let bytes = 0;
    let indexBytes: number | null = null;
    for (const path of paths) {
      if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
        problems.push(`game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
      }
      const abs = join(gameDir, path);
      const st = lstatSync(abs);
      if (st.isFile()) {
        bytes += st.size;
        if (path === 'index.html') indexBytes = st.size;
      } else if (!st.isDirectory()) {
        problems.push(`game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
    if (bytes > caps.game_max_bytes) {
      problems.push(`game/'s files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    }
    if (indexBytes === null) problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      problems.push(`screenshots/ has ${shots.length} files (max ${maxShots}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const abs = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(abs).size;
      if (size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(abs, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses. */
function refusalText(dir: string, caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = listProblems(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
