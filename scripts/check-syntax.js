// 轻量语法检查：逐个编译仓库内的 JS 文件，零额外依赖。
// 用法：npm run lint
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const TARGETS = ['app.js', 'playwright.config.js', 'tests', 'scripts'];

/** @returns {string[]} */
function collect(entry) {
  const full = path.join(ROOT, entry);
  if (!fs.existsSync(full)) return [];
  const stat = fs.statSync(full);
  if (stat.isDirectory()) {
    return fs.readdirSync(full).flatMap((name) => collect(path.join(entry, name)));
  }
  return full.endsWith('.js') ? [full] : [];
}

const files = [...new Set(TARGETS.flatMap(collect))].sort();
let failed = 0;

for (const file of files) {
  try {
    // 与 `node --check` 等价：只编译不执行
    new vm.Script(fs.readFileSync(file, 'utf8'), { filename: path.relative(ROOT, file) });
    console.log(`  ok  ${path.relative(ROOT, file)}`);
  } catch (error) {
    failed += 1;
    console.error(`  fail ${path.relative(ROOT, file)}`);
    console.error(String(error && error.message ? error.message : error));
  }
}

console.log(`\n${files.length - failed}/${files.length} files passed syntax check.`);
process.exit(failed ? 1 : 0);
