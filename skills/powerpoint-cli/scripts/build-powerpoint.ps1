[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Package,
    [Parameter(Mandatory = $true)][string]$OutDir,
    [string]$BaseName = 'presentation',
    [Parameter(Mandatory = $true)][string]$Node,
    [Parameter(Mandatory = $true)][string]$NodeModules,
    [switch]$VerifyWithPowerPoint
)

$ErrorActionPreference = 'Stop'
$packagePath = (Resolve-Path -LiteralPath $Package).Path
$outputRoot = [System.IO.Path]::GetFullPath($OutDir)
New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
$pptxPath = Join-Path $outputRoot "$BaseName.pptx"
$pdfPath = Join-Path $outputRoot "$BaseName.pdf"
$reportPath = Join-Path $outputRoot "$BaseName.powerpoint-report.json"
$env:NODE_PATH = $NodeModules

$builder = Join-Path $PSScriptRoot 'build-pptx.cjs'
$result = (& $Node $builder $packagePath $pptxPath $reportPath 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0) { throw "PowerPoint build failed: $result" }

if ($VerifyWithPowerPoint) {
    $verifier = Join-Path $PSScriptRoot 'verify-powerpoint.ps1'
    & $verifier -Pptx $pptxPath -Pdf $pdfPath -Report $reportPath | Out-Null
}

Get-Content -Raw -Encoding UTF8 -LiteralPath $reportPath
