const { execSync } = require('node:child_process');
const { existsSync } = require('node:fs');

// EAS installs dependencies from a source archive without Git metadata.
if (existsSync('.git')) {
  execSync('lefthook install', { stdio: 'inherit' });
}
