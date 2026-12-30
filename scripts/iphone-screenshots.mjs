// Runs the built app in a simulator and photographs its main screens. Used by iphone-check.yml.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8' });
const wait = (seconds) => execFileSync('sleep', [String(seconds)]);
const app = 'build/Build/Products/Release-iphonesimulator/Quests.app';
const id = 'com.triple60.quests';

const phones = Object.values(JSON.parse(simctl('list', 'devices', 'available', '--json')).devices)
  .flat()
  .filter((d) => /^iPhone \d+( Pro)?$/.test(d.name));
const phone = phones.at(-1);
console.log('Using', phone.name);
mkdirSync('shots', { recursive: true });
simctl('boot', phone.udid);
simctl('bootstatus', phone.udid, '-b');
// Links would otherwise stop at "Open in Quests?".
simctl('spawn', phone.udid, 'defaults', 'write', 'com.apple.launchservices.schemeapproval',
  'com.apple.CoreSimulator.CoreSimulatorBridge-->quests', '-string', id);
simctl('shutdown', phone.udid);
simctl('boot', phone.udid);
simctl('bootstatus', phone.udid, '-b');
simctl('install', phone.udid, app);

const shoot = (name) => {
  simctl('io', phone.udid, 'screenshot', `shots/${name}.png`);
  // A small copy in the log, for anyone who can't download the full one.
  execFileSync('sips', ['-Z', '1100', '-s', 'format', 'jpeg', '-s', 'formatOptions', '55', `shots/${name}.png`, '--out', `/tmp/${name}.jpg`]);
  const text = readFileSync(`/tmp/${name}.jpg`).toString('base64');
  // In pieces, because very long lines get dropped.
  for (let i = 0; i < text.length; i += 8000) console.log(`IMAGE ${name} ${text.slice(i, i + 8000)}`);
};
const open = (url) => simctl('openurl', phone.udid, url);

simctl('launch', phone.udid, id);
wait(15);
shoot('1-log');
open('quests://quest?id=sample-trip');
wait(5);
shoot('2-quest');
open('quests://settings?view=trello');
wait(5);
shoot('3-trello');
simctl('terminate', phone.udid, id);
open('quests://quest?id=sample-tap');
wait(8);
shoot('4-opened-from-widget');
console.log(simctl('spawn', phone.udid, 'log', 'show', '--last', '4m', '--style', 'compact', '--predicate', 'process CONTAINS "Quests" AND eventMessage CONTAINS[c] "error" AND NOT subsystem BEGINSWITH "com.apple"').slice(-5000));

// A crash leaves a report, and what the widget was given can be read back.
writeFileSync(
  'shots/log.txt',
  simctl('spawn', phone.udid, 'log', 'show', '--last', '3m', '--style', 'compact', '--predicate',
    'process == "Quests" AND (messageType == error OR messageType == fault OR subsystem == "com.facebook.react.log")').slice(-60_000),
);
const group = simctl('get_app_container', phone.udid, id, 'groups');
console.log(group);
const folder = group.split('\t').at(-1).trim().split('\n')[0];
console.log(execFileSync('sh', ['-c', `plutil -p "${folder}"/Library/Preferences/*.plist | cut -c1-3000 || true`], { encoding: 'utf8' }));
if (!simctl('spawn', phone.udid, 'launchctl', 'list').includes(id)) throw new Error('The app is no longer running');
