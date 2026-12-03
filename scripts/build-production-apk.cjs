const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dotenv = require('dotenv');

const projectRoot = path.resolve(__dirname, '..');
const androidRoot = path.join(projectRoot, 'android');
const stampFile = path.join(androidRoot, '.snapvocab-prebuild-stamp.json');
const isWindows = process.platform === 'win32';
const envFile = path.join(projectRoot, '.env.production');

if (!fs.existsSync(envFile)) {
  throw new Error('Create .env.production before building the production APK.');
}

const loaded = dotenv.config({ path: envFile, override: true, quiet: true });
if (loaded.error) {
  throw loaded.error;
}
if (process.env.EXPO_PUBLIC_APP_ENV !== 'production') {
  throw new Error('.env.production must set EXPO_PUBLIC_APP_ENV=production.');
}

process.env.NODE_ENV = 'production';
process.env.STRICT_ENV_VALIDATION = '1';
process.env.CI = '1';

function parseCliOptions(argv) {
  let clean = process.env.CLEAN_PREBUILD === '1';
  let archs = process.env.ANDROID_ARCHS || 'arm64-v8a,armeabi-v7a';
  let noDaemon = process.env.GRADLE_NO_DAEMON === '1';

  for (const arg of argv) {
    if (arg === '--clean') {
      clean = true;
    }
    else if (arg === '--no-daemon') {
      noDaemon = true;
    }
    else if (arg.startsWith('--arch=')) {
      const value = arg.slice('--arch='.length).trim();
      if (!value) {
        throw new Error('--arch requires a non-empty comma-separated ABI list.');
      }
      archs = value;
    }
  }

  return { clean, archs, noDaemon };
}

function collectFilesRecursive(dirPath, files) {
  if (!fs.existsSync(dirPath)) {
    return;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(fullPath, files);
    }
    else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
}

function computePrebuildHash() {
  const hash = crypto.createHash('sha256');
  const candidates = [
    'app.config.ts',
    'package.json',
    'pnpm-lock.yaml',
    '.env.production',
    'env.ts',
    'eas.json',
  ].map(rel => path.join(projectRoot, rel));

  collectFilesRecursive(path.join(projectRoot, 'plugins'), candidates);

  for (const filePath of candidates) {
    const rel = path.relative(projectRoot, filePath).replace(/\\/g, '/');
    if (fs.existsSync(filePath)) {
      hash.update(rel);
      hash.update('\0');
      hash.update(fs.readFileSync(filePath));
      hash.update('\0');
    }
  }
  return hash.digest('hex');
}

function shouldRunPrebuild(clean, expectedHash) {
  const gradlewPath = path.join(androidRoot, isWindows ? 'gradlew.bat' : 'gradlew');
  if (clean || !fs.existsSync(gradlewPath) || !fs.existsSync(stampFile)) {
    return true;
  }
  try {
    const existing = JSON.parse(fs.readFileSync(stampFile, 'utf8'));
    return existing.variant !== 'production' || existing.hash !== expectedHash;
  }
  catch {
    return true;
  }
}

function detectCompilerLauncher() {
  for (const tool of ['sccache', 'ccache']) {
    const probe = spawnSync(tool, ['--version'], {
      stdio: 'ignore',
      shell: isWindows,
    });
    if (probe.status === 0) {
      return tool;
    }
  }
  return null;
}

function run(command, args, cwd = projectRoot) {
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    stdio: 'inherit',
    shell: isWindows,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const options = parseCliOptions(process.argv.slice(2));
const prebuildHash = computePrebuildHash();

if (shouldRunPrebuild(options.clean, prebuildHash)) {
  run('pnpm', ['exec', 'expo', 'prebuild', '--platform', 'android', '--no-install']);

  // Autolinking can retain the development package when switching app variants.
  for (const generated of [
    path.join(androidRoot, 'build', 'generated', 'autolinking'),
    path.join(androidRoot, 'app', 'build', 'generated', 'autolinking'),
  ]) {
    const relative = path.relative(androidRoot, generated);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error('Refusing to remove generated files outside the Android project.');
    }
    fs.rmSync(generated, { recursive: true, force: true });
  }

  fs.mkdirSync(androidRoot, { recursive: true });
  fs.writeFileSync(
    stampFile,
    JSON.stringify({ variant: 'production', hash: prebuildHash }, null, 2),
    'utf8',
  );
}
else {
  console.log('Native config unchanged; skipping expo prebuild (pass --clean to force).');
}

const compilerLauncher = detectCompilerLauncher();
if (compilerLauncher) {
  console.log(`Using native compiler cache: ${compilerLauncher}`);
  process.env.CMAKE_C_COMPILER_LAUNCHER = compilerLauncher;
  process.env.CMAKE_CXX_COMPILER_LAUNCHER = compilerLauncher;
}

const workers = process.env.GRADLE_MAX_WORKERS || String(Math.max(2, Math.min(os.cpus().length - 2, 8)));
const gradleArgs = [
  ':app:assembleRelease',
  '--build-cache',
  '--parallel',
  `--max-workers=${workers}`,
  '-Dorg.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=768m',
  `-PreactNativeArchitectures=${options.archs}`,
];
if (options.noDaemon) {
  gradleArgs.push('--no-daemon');
}

console.log(`Building Android release APK (ABIs: ${options.archs}, workers: ${workers})...`);
run(isWindows ? 'gradlew.bat' : './gradlew', gradleArgs, androidRoot);

const apk = path.join(androidRoot, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(apk)) {
  throw new Error('Gradle completed without producing app-release.apk.');
}
console.log(`\nProduction APK: ${apk}`);
