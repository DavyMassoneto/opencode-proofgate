#!/usr/bin/env bash
set -euo pipefail
exec node --input-type=module - "$@" <<'NODE'
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';

const PACKAGE_NAME = 'opencode-proofgate';
const PACKAGE_URL = 'https://registry.npmjs.org/opencode-proofgate';
const STABLE_PATTERN = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const MODES = ['prepare', 'publish', 'verify-published'];
const VERIFY_ATTEMPTS = 40;
const VERIFY_DELAY_MS = 15000;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) {
      args._.push(token);
      continue;
    }
    const name = token.slice(2);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      fail(`missing value for --${name}`);
    }
    args[name] = value;
    index += 1;
  }
  return args;
}

function emit(key, value) {
  const line = `${key}=${value}\n`;
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, line);
  }
  process.stdout.write(line);
}

function localIntegrity(path) {
  return `sha512-${createHash('sha512').update(readFileSync(path)).digest('base64')}`;
}

function parseStable(version) {
  const match = STABLE_PATTERN.exec(version);
  if (!match) {
    fail(`version is not strict stable SemVer: ${version}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareStable(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }
  return 0;
}

async function fetchMetadata() {
  let response;
  try {
    response = await fetch(PACKAGE_URL, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
  } catch (error) {
    fail(`registry transport error: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (response.status !== 200) {
    fail(`registry returned HTTP ${response.status}`);
  }
  let metadata;
  try {
    metadata = await response.json();
  } catch (error) {
    fail(`registry JSON is invalid: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (metadata === null || typeof metadata !== 'object') {
    fail('registry metadata is not an object');
  }
  if (metadata.name !== PACKAGE_NAME) {
    fail(`registry package name is not ${PACKAGE_NAME}`);
  }
  if (metadata.versions === null || typeof metadata.versions !== 'object') {
    fail('registry metadata has no versions');
  }
  const latest = metadata['dist-tags']?.latest;
  if (typeof latest !== 'string' || latest.length === 0) {
    fail('registry metadata has no latest dist-tag');
  }
  return [metadata, latest];
}

function publishedIntegrity(metadata, version) {
  if (!Object.hasOwn(metadata.versions, version)) {
    return null;
  }
  const entry = metadata.versions[version];
  const value = entry?.dist?.integrity;
  if (typeof value !== 'string' || value.length === 0) {
    fail(`published version ${version} has no dist.integrity`);
  }
  return value;
}

async function verifyPublished(version, local) {
  let reason = 'version is still missing';
  for (let attempt = 1; attempt <= VERIFY_ATTEMPTS; attempt += 1) {
    const [metadata] = await fetchMetadata();
    const published = publishedIntegrity(metadata, version);
    if (published === local) {
      emit('publish', 'false');
      emit('integrity', local);
      return;
    }
    reason = published === null ? 'version is still missing' : 'digest does not match';
    if (attempt < VERIFY_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, VERIFY_DELAY_MS));
    }
  }
  fail(`published integrity verification failed: ${reason}`);
}

async function check(mode, version, tarball) {
  parseStable(version);
  const local = localIntegrity(tarball);
  if (mode === 'verify-published') {
    await verifyPublished(version, local);
    return;
  }
  const [metadata, latest] = await fetchMetadata();
  parseStable(latest);
  const published = publishedIntegrity(metadata, version);
  if (published !== null) {
    if (published !== local) {
      fail(`version ${version} is already published with a different digest`);
    }
    emit('publish', 'false');
    emit('dist_tag', 'latest');
    emit('latest', latest);
    emit('integrity', local);
    return;
  }
  const comparison = compareStable(parseStable(version), parseStable(latest));
  if (comparison === 0) {
    fail(`latest points to ${version} but the version is not published`);
  }
  if (comparison < 0) {
    if (mode === 'prepare') {
      fail(`refusing to publish ${version}: latest is ${latest}`);
    }
    emit('publish', 'true');
    emit('dist_tag', `release-${version}`);
    emit('latest', latest);
    emit('integrity', local);
    return;
  }
  emit('publish', 'true');
  emit('dist_tag', 'latest');
  emit('latest', latest);
  emit('integrity', local);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!MODES.includes(args.mode)) {
    fail(`mode must be one of ${MODES.join(', ')}`);
  }
  if (!args.version) {
    fail('missing --version');
  }
  if (!args.tarball) {
    fail('missing --tarball');
  }
  await check(args.mode, args.version, args.tarball);
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
NODE
