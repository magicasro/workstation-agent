$starter = "C:\Dev\tauri-starter"
$projects = @(
  @{ Path = "C:\Dev\tauri"; Pkg = "tauri-app"; Core = "tauri-app-core" },
  @{ Path = "C:\Dev\tauri2"; Pkg = "tauri2"; Core = "tauri2-core" },
  @{ Path = "C:\Dev\tauri3"; Pkg = "tauri3"; Core = "tauri3-core" },
  @{ Path = "C:\Dev\tauri4"; Pkg = "tauri4"; Core = "tauri4-core" },
  @{ Path = "C:\Dev\tauri5"; Pkg = "tauri5"; Core = "tauri5-core" }
)

$testFiles = Get-ChildItem "$starter\src" -Recurse -Include "*.test.ts", "*.test.tsx"
$coreSrc = "$starter\src-tauri\crates\core"

foreach ($proj in $projects) {
  foreach ($f in $testFiles) {
    $rel = $f.FullName.Substring("$starter\src\".Length)
    $dest = Join-Path $proj.Path "src\$rel"
    $destDir = Split-Path $dest -Parent
    if (-not (Test-Path $destDir)) {
      New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    }
    Copy-Item $f.FullName $dest -Force
  }

  $coreDest = Join-Path $proj.Path "src-tauri\crates\core"
  if (Test-Path $coreDest) { Remove-Item $coreDest -Recurse -Force }
  Copy-Item $coreSrc $coreDest -Recurse -Force

  $coreIdent = $proj.Core.Replace('-', '_')

  $coreToml = Join-Path $coreDest "Cargo.toml"
  (Get-Content $coreToml -Raw) `
    -replace 'tauri-starter-core', $proj.Core `
    -replace 'tauri-starter', $proj.Pkg | Set-Content $coreToml -NoNewline

  $libRs = Join-Path $coreDest "src\lib.rs"
  (Get-Content $libRs -Raw) `
    -replace 'tauri-starter-core', $proj.Core `
    -replace 'tauri-starter', $proj.Pkg | Set-Content $libRs -NoNewline

  Copy-Item "$starter\src-tauri\src\types.rs" (Join-Path $proj.Path "src-tauri\src\types.rs") -Force
  Copy-Item "$starter\src-tauri\src\utils\platform.rs" (Join-Path $proj.Path "src-tauri\src\utils\platform.rs") -Force

  $typesPath = Join-Path $proj.Path "src-tauri\src\types.rs"
  (Get-Content $typesPath -Raw) -replace 'tauri_starter_core', $coreIdent | Set-Content $typesPath -NoNewline

  $platPath = Join-Path $proj.Path "src-tauri\src\utils\platform.rs"
  (Get-Content $platPath -Raw) -replace 'tauri_starter_core', $coreIdent | Set-Content $platPath -NoNewline

  $cargoToml = Join-Path $proj.Path "src-tauri\Cargo.toml"
  $content = Get-Content $cargoToml -Raw
  if ($content -notmatch '\[workspace\]') {
    $content = "[workspace]`nmembers = [`".`", `"crates/core`"]`nresolver = `"2`"`n`n" + $content
  }
  if ($content -notmatch [regex]::Escape($proj.Core)) {
    $content = $content -replace '(\[dependencies\]\r?\n)', "`$1$($proj.Core) = { path = `"crates/core`" }`n"
  }
  Set-Content $cargoToml $content -NoNewline

  $pkgJson = Join-Path $proj.Path "package.json"
  $pkg = Get-Content $pkgJson -Raw
  if ($pkg -match '"rust:test": "cd src-tauri && cargo test"') {
    $pkg = $pkg -replace '"rust:test": "cd src-tauri && cargo test"', "`"rust:test`": `"cd src-tauri && cargo test -p $($proj.Core)`""
    Set-Content $pkgJson $pkg -NoNewline
  }

  Write-Host "Synced $($proj.Path) ($($proj.Core))"
}

Write-Host "All projects synced."