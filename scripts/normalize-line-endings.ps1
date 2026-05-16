# One-time helper after clone on Windows: rewrites text files to LF.
# Permanent fix is .gitattributes — Git keeps LF on checkout after pull.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

$patterns = @('*.sh', '*.js', '*.jsx', '*.json', '*.css', '*.html', '*.yml', '*.yaml', 'Dockerfile', '.gitattributes', '.editorconfig')
$files = foreach ($p in $patterns) {
  Get-ChildItem -Path $root -Recurse -Filter $p -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\node_modules\\' }
}

$count = 0
foreach ($f in $files) {
  $text = [IO.File]::ReadAllText($f.FullName)
  $normalized = $text -replace "`r`n", "`n" -replace "`r", "`n"
  if ($normalized -ne $text) {
    [IO.File]::WriteAllText($f.FullName, $normalized)
    $count++
  }
}

Write-Host "Normalized LF in $count file(s) under $root"
