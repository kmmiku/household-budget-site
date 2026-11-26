// NestEgg entrypoint — hands the household budget site to make.fun's grader.
//
// The site itself is plain static files in app/ (one HTML page, one CSS file
// and a handful of ES modules — no build step, nothing fetched from the
// network), and screenshots/ holds renders of it in a browser. This program
// copies both trees into the output directory and writes dossier.json with
// the kit's vendored library, the summary the judge reads: the screenshots,
// the first load's files and bytes, and the source.
//
// Run it locally the same way the grader does, with MAKEFUN_OUTPUT_DIR
// standing in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It must write the same bytes every time it runs: it only copies files and
// builds the dossier from them, so two runs are byte for byte identical.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Directory this file lives in, and where the grader wants the output.
const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'app'), join(outDir, 'app'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The caps match the gate: at most 4 screenshots of 256 KiB, app/ at most
// 993 files and 16 MiB, and the dossier text at most 160 KiB.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
