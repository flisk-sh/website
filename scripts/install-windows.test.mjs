import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const installer = fileURLToPath(new URL("../install.ps1", import.meta.url));

test("Windows installer extracts the engine with Git for Windows tar first on PATH", {
  skip: process.platform !== "win32" || process.arch !== "x64",
}, () => {
  const gitExecPath = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
  const gitTools = resolve(gitExecPath, "../../../usr/bin");
  assert.match(execFileSync(join(gitTools, "tar.exe"), ["--version"], { encoding: "utf8" }), /GNU tar/);
  const systemTar = join(process.env.SystemRoot, "System32", "tar.exe");
  const powershell = join(process.env.SystemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const root = mkdtempSync(join(tmpdir(), "flisk install test "));
  try {
    const release = join(root, "release");
    const staging = join(root, "archive source");
    const installed = join(root, "installed files");
    const temp = join(root, "installer temp");
    const engine = join(staging, "flisk-cli");
    for (const directory of [release, engine, temp]) mkdirSync(directory, { recursive: true });
    writeFileSync(join(engine, "marker.txt"), "engine fixture\n");
    const exe = join(release, "flisk-windows-amd64.exe");
    const archive = join(release, "flisk-cli-engine.tar.gz");
    // Use Node's --version as an observable stand-in for the real Flisk binary.
    copyFileSync(process.execPath, exe);
    execFileSync(systemTar, ["-czf", archive, "-C", staging, "flisk-cli"]);
    writeFileSync(join(release, "checksums.txt"), [exe, archive].map((file) =>
      `${createHash("sha256").update(readFileSync(file)).digest("hex")}  ${basename(file)}\n`).join(""));

    // Supply a local release and replace only the persistent user PATH write.
    const setup = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ((Get-Command tar.exe).Source -ine $env:FLISK_TEST_TAR) { throw 'Git for Windows tar must be first on PATH.' }
function Invoke-WebRequest {
    param([switch]$UseBasicParsing, [string]$Uri, [string]$OutFile)
    Copy-Item -LiteralPath (Join-Path $env:FLISK_TEST_RELEASE ([uri]$Uri).Segments[-1]) -Destination $OutFile
}
$source = [IO.File]::ReadAllText($env:FLISK_TEST_INSTALLER)
$pathWrite = '[Environment]::SetEnvironmentVariable(''Path'', $newUserPath, ''User'')'
if ([regex]::Matches($source, [regex]::Escape($pathWrite)).Count -ne 1) {
    throw 'The installer PATH write changed. Update the isolated test before running.'
}
$source = $source.Replace($pathWrite, 'Write-Host ''Skipped the persistent PATH write for this test.''')
& ([scriptblock]::Create($source))
`;
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
      !/^(path|psmodulepath|tmp|temp)$/i.test(name)));
    const result = spawnSync(powershell, ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(setup, "utf16le").toString("base64")], {
      cwd: root,
      env: {
        ...env, PATH: `${gitTools};${process.env.PATH}`, TMP: temp, TEMP: temp,
        FLISK_INSTALL_DIR: installed, FLISK_TEST_RELEASE: release,
        FLISK_TEST_INSTALLER: installer, FLISK_TEST_TAR: join(gitTools, "tar.exe"),
      },
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(result.status, 0, String(result.error ?? "") + result.stdout + result.stderr);
    assert.match(result.stdout, /Flisk installed to .*flisk\.exe \(v\d+/);
    assert.equal(readFileSync(join(installed, "flisk-cli", "marker.txt"), "utf8"), "engine fixture\n");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
