# Run from a trusted source checkout. No dependencies are downloaded.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root 'SteamShelf'
$manifest = Get-Content -Raw -Encoding UTF8 (Join-Path $source 'manifest.json') | ConvertFrom-Json
$output = Join-Path $root ("SteamShelf-" + $manifest.version + ".zip")
$paths = @('LICENSE','manifest.json','index.html','style.css','tiles.css','sale.css',
  'app.js','background.js','book.js','client.js','core.js','fees.js','form.js','guard.js',
  'inventory.js','reader.js','recovery.js','sale-bar.js','icons/16.png','icons/32.png',
  'icons/48.png','icons/128.png','icons/logo.svg', '使用说明.txt')
if (Test-Path -LiteralPath $output) { throw "Already exists: $output" }
foreach ($path in $paths) {
  if (!(Test-Path -LiteralPath (Join-Path $source $path) -PathType Leaf)) { throw "Missing: $path" }
}
$archive = [IO.Compression.ZipFile]::Open($output,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try {
  foreach ($path in $paths) {
    $entry = $archive.CreateEntry($path, [IO.Compression.CompressionLevel]::Optimal)
    $entry.LastWriteTime = [DateTimeOffset]::new(2026,1,1,0,0,0,[TimeSpan]::Zero)
    $data = [IO.File]::ReadAllBytes((Join-Path $source $path))
    $stream = $entry.Open()
    try { $stream.Write($data, 0, $data.Length) } finally { $stream.Dispose() }
  }
} finally { $archive.Dispose() }
Get-FileHash -LiteralPath $output -Algorithm SHA256
