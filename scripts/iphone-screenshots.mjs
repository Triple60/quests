// Runs the built app in a simulator, photographs its main screens, and checks that it can refresh while closed.
// Used by iphone-check.yml.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', maxBuffer: 1e8 });
const wait = (seconds) => execFileSync('sleep', [String(seconds)]);
const id = 'com.triple60.quests';

const phone = Object.values(JSON.parse(simctl('list', 'devices', 'available', '--json')).devices)
  .flat()
  .filter((d) => /^iPhone \d+( Pro)?$/.test(d.name))
  .at(-1);
const { udid } = phone;
console.error('Using', phone.name);
mkdirSync('shots', { recursive: true });
simctl('boot', udid);
simctl('bootstatus', udid, '-b');
// Links would otherwise stop at "Open in Quests?".
const approval = ['com.apple.launchservices.schemeapproval', 'com.apple.CoreSimulator.CoreSimulatorBridge-->quests'];
simctl('spawn', udid, 'defaults', 'write', ...approval, '-string', id);
simctl('shutdown', udid);
simctl('boot', udid);
simctl('bootstatus', udid, '-b');
simctl('install', udid, 'Quests.app');

const problems = [];
const reports = `${process.env.HOME}/Library/Logs/DiagnosticReports`;
const crashes = () => (existsSync(reports) ? readdirSync(reports).filter((f) => f.startsWith('Quests')) : []);
const known = new Set(crashes());

const running = () => simctl('spawn', udid, 'launchctl', 'list').includes(id);
const stop = () => {
  try {
    simctl('terminate', udid, id);
  } catch {
    // It wasn't running.
  }
};
const open = (url) => simctl('openurl', udid, url);
const launch = (env = {}) =>
  execFileSync('xcrun', ['simctl', 'launch', udid, id], { env: { ...process.env, ...env }, encoding: 'utf8' });

/** What the app said since `start`, leaving out Apple's own chatter. */
const said = (start) =>
  simctl(
    'spawn', udid, 'log', 'show', '--last', `${Math.ceil((Date.now() - start) / 1000) + 1}s`, '--style', 'compact',
    '--predicate',
    'process == "Quests" AND (subsystem == "com.triple60.quests" OR subsystem == "com.facebook.react.log" OR ' +
      '(messageType IN {16, 17} AND NOT subsystem BEGINSWITH "com.apple"))',
  ).slice(-4000); // prettier-ignore

function explainCrashes() {
  for (const name of crashes().filter((f) => !known.has(f))) {
    known.add(name);
    const report = JSON.parse(readFileSync(`${reports}/${name}`, 'utf8').split('\n').slice(1).join('\n'));
    const show = (frames = []) =>
      frames.slice(0, 40).map((f) => `    ${report.usedImages[f.imageIndex]?.name} ${f.symbol ?? f.imageOffset}`);
    console.error('CRASH', name, JSON.stringify([report.exception, report.termination, report.asi]).slice(0, 2000));
    console.error(show(report.lastExceptionBacktrace).join('\n'));
    console.error('  on the thread that crashed');
    console.error(show((report.threads.find((t) => t.triggered) ?? report.threads[0]).frames).join('\n'));
  }
}

function step(name, act, seconds) {
  const start = Date.now();
  act();
  wait(seconds);
  simctl('io', udid, 'screenshot', `shots/${name}.png`);
  const alive = running();
  const log = said(start);
  console.error(`STEP ${name} ${alive ? 'fine' : 'NOT RUNNING'}\n${log}`);
  if (!alive) {
    problems.push(`${name}: the app quit`);
    wait(12);
    explainCrashes();
  }
  // A small copy in the log, for anyone who can't download the full one. In pieces, because long lines get dropped.
  const small = ['-Z', '1100', '-s', 'format', 'jpeg', '-s', 'formatOptions', '55'];
  execFileSync('sips', [...small, `shots/${name}.png`, '--out', `/tmp/${name}.jpg`]);
  const text = readFileSync(`/tmp/${name}.jpg`).toString('base64');
  for (let i = 0; i < text.length; i += 8000) {
    console.log(`IMAGE ${name} ${text.slice(i, i + 8000)}`);
    execFileSync('sleep', ['0.3']);
  }
  return log;
}

step('1-log', launch, 15);
step('2-quest', () => open('quests://quest?id=sample-trip'), 5);
step('3-trello', () => open('quests://settings?view=trello'), 5);
stop();
step('4-opened-from-widget', () => open('quests://quest?id=sample-tap'), 10);

// Woken by iOS: with the app open, with it only just launched, and before it has a window, as when it was closed.
for (const how of ['window', 'soon', 'now']) {
  stop();
  const log = step(`5-refresh-${how}`, () => launch({ SIMCTL_CHILD_QUESTS_REFRESH: how }), 15);
  if (!/refresh: begin/.test(log) || !/refresh: end/.test(log)) problems.push(`${how}: no answer to a refresh`);
}
step('6-opened-after-refresh', () => open('quests://quest?id=sample-tap'), 5);

console.error(problems.length ? `PROBLEMS\n${problems.join('\n')}` : 'ALL FINE');
process.exitCode = problems.length ? 1 : 0;
