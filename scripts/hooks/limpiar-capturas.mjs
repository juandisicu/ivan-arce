// Borra capturas y reportes temporales de Playwright al terminar la sesión (plan, sección 6).
// Las capturas que sirven de prueba se guardan en docs/capturas/ y no se tocan.
import { rmSync } from 'node:fs';
import { join } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
for (const d of ['test-results', 'playwright-report', '.playwright-mcp']) {
  rmSync(join(root, d), { recursive: true, force: true });
}
