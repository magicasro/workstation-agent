#Requires -Version 7.0
$bindings = 'C:\Dev\workstation-agent\src\lib\bindings.ts'
$minBytes = 500

if (-not (Test-Path $bindings)) {
    Write-Host "CHYBA: $bindings neexistuje" -ForegroundColor Red
    exit 1
}

$size = (Get-Item $bindings).Length
$content = Get-Content $bindings -Raw
if ($size -lt $minBytes -or $content -notmatch 'export const commands') {
    Write-Host "CHYBA: bindings.ts je prazdny alebo poskodeny (size=$size)." -ForegroundColor Red
    Write-Host 'Obnov subor z git alebo spust: pnpm run rust:bindings' -ForegroundColor Yellow
    exit 1
}

Write-Host "bindings.ts OK ($size bytes)" -ForegroundColor Green