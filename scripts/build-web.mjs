// Builds the website, which lives under /quests on GitHub Pages.
// The iPhone app must not have that setting: it would put a folder where the app's own file goes. And a permanent
// app.config.js would stop Expo's build tool from saving its settings in app.json. So it exists only during this build.
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const config = 'app.config.js';
writeFileSync(config, "module.exports = ({ config }) => ({ ...config, experiments: { baseUrl: '/quests' } });\n");
try {
  const args = ['expo', 'export', '-p', 'web', ...process.argv.slice(2)];
  process.exitCode = spawnSync('npx', args, { stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1;
} finally {
  rmSync(config);
}
