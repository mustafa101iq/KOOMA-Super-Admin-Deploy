// Runs every tests/*.cjs file in its own Node process; exits non-zero if any fails.
const {spawnSync} = require('child_process');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'tests');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.cjs')).sort();
let failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(dir, f)], {encoding: 'utf8'});
  const last = (r.stdout || '').trim().split('\n').pop();
  if (r.status === 0) console.log(`ok   ${f}  ${last}`);
  else { failed++; console.log(`FAIL ${f}\n${(r.stdout || '').slice(-1500)}\n${(r.stderr || '').slice(-1500)}`); }
}
console.log(`\n${files.length - failed}/${files.length} test files passed`);
process.exit(failed ? 1 : 0);
