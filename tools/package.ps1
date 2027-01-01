#Requires -Version 7.3
# Prepare the release locally. No GitHub access or token is needed here.
param([string]$SigningKey = (Join-Path $HOME '.tauri/dark-earth-companion/updater.key.dpapi'))
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (git status --porcelain) { throw 'Commit the release changes before packaging.' }
    if (!(Test-Path -LiteralPath $SigningKey)) { throw 'Missing local DPAPI signing key.' }
    $project = cargo metadata --format-version 1 --no-deps --locked | ConvertFrom-Json
    $version = ($project.packages | Where-Object { $_.name -eq 'dark-earth-companion' }).version
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected a stable version.' }
    $name = 'Dark-Earth-Companion.exe'
    $exe = Join-Path (Get-Location) "release/$name"
    cargo test --release --locked
    cargo build --release --locked
    $build = Join-Path $project.target_directory 'release/dark-earth-companion.exe'
    $check = Start-Process -FilePath $build -ArgumentList '--check' -WindowStyle Hidden -Wait -PassThru
    if ($check.ExitCode) { throw "Smoke test failed ($($check.ExitCode))" }
    New-Item -ItemType Directory -Force release | Out-Null
    Copy-Item -LiteralPath $build -Destination $exe

    # Restore the pinned CLI before accessing the key. Only the local signer
    # subprocess receives it. Never pass a private key on the command line.
    npm.cmd ci --prefix $PSScriptRoot --ignore-scripts --no-audit --no-fund
    $signer = [System.Diagnostics.ProcessStartInfo]::new((Get-Command node.exe).Source)
    $signer.UseShellExecute = $false
    $signer.CreateNoWindow = $true
    $signer.RedirectStandardOutput = $true
    $signer.ArgumentList.Add((Join-Path $PSScriptRoot 'node_modules/@tauri-apps/cli/tauri.js'))
    foreach ($arg in @('signer','sign','--app-version',$version,$exe)) { $signer.ArgumentList.Add($arg) }
    $protected = Get-Content -LiteralPath $SigningKey | ConvertTo-SecureString
    try {
        $signer.Environment['TAURI_SIGNING_PRIVATE_KEY'] = [System.Net.NetworkCredential]::new('', $protected).Password
        $process = [System.Diagnostics.Process]::Start($signer)
    } finally {
        $signer.Environment.Clear()
        $protected.Dispose()
    }
    $process.StandardOutput.ReadToEnd() | Out-Null
    $process.WaitForExit()
    if ($process.ExitCode) { throw 'Signing failed.' }
    $manifest = @{
        version = $version
        platforms = @{
            'windows-x86_64' = @{
                url = "https://github.com/ArkhanLight/Dark-Earth-Companion/releases/download/v$version/$name"
                signature = (Get-Content -LiteralPath "$exe.sig" -Raw).Trim()
            }
        }
    }
    $manifest | ConvertTo-Json -Depth 5 | Set-Content release/latest.json -Encoding utf8NoBOM
    $digest = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant()
    "$digest  $name" | Set-Content release/SHA256SUMS.txt -Encoding ascii
    cargo test --release --locked verify_release_files -- --ignored
    Write-Output "Verified version $version in release/."
} finally {
    Pop-Location
}
