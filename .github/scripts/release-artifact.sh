#!/usr/bin/env bash
set -euo pipefail
exec node --input-type=module - "$@" <<'NODE'
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const PACKAGE_NAME = 'opencode-proofgate';
const TAG_PATTERN = /^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const SHA512_PATTERN = /^[0-9a-f]{128}$/;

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

function tagVersion(tag) {
  if (!TAG_PATTERN.test(tag)) {
    fail(`tag is not strict stable SemVer: ${tag}`);
  }
  return tag.slice(1);
}

function validate(args) {
  tagVersion(args.tag);
  const expected = String(args.sha512 ?? '').toLowerCase();
  if (!SHA512_PATTERN.test(expected)) {
    fail('sha512 must be 128 hexadecimal characters');
  }
}

function sha512(path) {
  return createHash('sha512').update(readFileSync(path)).digest('hex');
}

function integrity(path) {
  return `sha512-${createHash('sha512').update(readFileSync(path)).digest('base64')}`;
}

function tarballManifest(path) {
  return JSON.parse(execFileSync('tar', ['-xOf', path, 'package/package.json'], { encoding: 'utf8' }));
}

function tagManifest(tag) {
  return JSON.parse(execFileSync('git', ['show', `refs/tags/${tag}:package.json`], { encoding: 'utf8' }));
}

function assertManifest(manifest, version, label) {
  if (manifest.name !== PACKAGE_NAME) {
    fail(`${label} name is not ${PACKAGE_NAME}`);
  }
  if (manifest.version !== version) {
    fail(`${label} version ${manifest.version} is not ${version}`);
  }
}

function verify(args) {
  const version = tagVersion(args.tag);
  const expected = String(args.sha512 ?? '').toLowerCase();
  if (!SHA512_PATTERN.test(expected)) {
    fail('sha512 must be 128 hexadecimal characters');
  }
  const expectedName = `${PACKAGE_NAME}-${version}.tgz`;
  if (basename(args.tarball) !== expectedName) {
    fail(`tarball name must be ${expectedName}`);
  }
  const actual = sha512(args.tarball);
  if (actual !== expected) {
    fail('tarball SHA-512 does not match the expected digest');
  }
  assertManifest(tarballManifest(args.tarball), version, 'tarball manifest');
  assertManifest(tagManifest(args.tag), version, 'tag manifest');
  console.log(JSON.stringify({ tag: args.tag, version, sha512: actual, integrity: integrity(args.tarball) }));
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  if (command === 'version') {
    console.log(tagVersion(args.tag));
    return;
  }
  if (command === 'validate') {
    validate(args);
    return;
  }
  if (command === 'sha512') {
    console.log(sha512(args.tarball));
    return;
  }
  if (command === 'verify') {
    verify(args);
    return;
  }
  fail(`unknown command: ${command ?? ''}`);
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
NODE
