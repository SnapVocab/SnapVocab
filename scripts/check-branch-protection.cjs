const { execFileSync } = require('node:child_process');

if (process.env.SKIP_BRANCH_PROTECTION) {
  process.exit(0);
}

const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
  encoding: 'utf8',
}).trim();

if (/^(?:main|master)$/.test(branch)) {
  console.error(`>> Direct commits to the ${branch} branch are not allowed. Please choose a new branch name.`);
  process.exit(1);
}

