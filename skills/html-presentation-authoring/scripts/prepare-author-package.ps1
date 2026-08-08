[CmdletBinding(DefaultParameterSetName = 'Assemble')]
param(
    [Parameter(Mandatory = $true, ParameterSetName = 'Create')]
    [string]$Destination,

    [Parameter(Mandatory = $true, ParameterSetName = 'Assemble')]
    [string]$Package,

    [Parameter(ParameterSetName = 'Create')]
    [string]$Title,

    [Parameter(ParameterSetName = 'Create')]
    [string]$Id,

    [string]$Node
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Write-Utf8NoBom([string]$Path, [string]$Value) {
    [System.IO.File]::WriteAllText($Path, $Value, [System.Text.UTF8Encoding]::new($false))
}

if ($PSCmdlet.ParameterSetName -eq 'Create') {
    $templateRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\html-starter'))
    $destinationPath = [System.IO.Path]::GetFullPath($Destination)
    if (Test-Path -LiteralPath $destinationPath) {
        if (-not (Test-Path -LiteralPath $destinationPath -PathType Container)) { throw "Destination is not a directory: $destinationPath" }
        if (@(Get-ChildItem -LiteralPath $destinationPath -Force).Count -gt 0) { throw "Destination must be empty: $destinationPath" }
    } else {
        New-Item -ItemType Directory -Path $destinationPath | Out-Null
    }
    foreach ($item in Get-ChildItem -LiteralPath $templateRoot -Force) {
        Copy-Item -LiteralPath $item.FullName -Destination $destinationPath -Recurse -Force
    }
    New-Item -ItemType Directory -Path (Join-Path $destinationPath 'assets') -Force | Out-Null
    $configPath = Join-Path $destinationPath 'deck.config.json'
    $config = Get-Content -Raw -Encoding UTF8 -LiteralPath $configPath | ConvertFrom-Json
    $config.id = if ($Id) { $Id } else { Split-Path -Leaf $destinationPath }
    if ($Title) { $config.title = $Title }
    Write-Utf8NoBom $configPath (($config | ConvertTo-Json -Depth 100) + "`n")
} else {
    $configPath = (Resolve-Path -LiteralPath $Package).Path
}

if (-not $Node) {
    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    if (-not $nodeCommand) { throw 'Node.js was not found. Pass -Node from codex_app__load_workspace_dependencies.' }
    $Node = $nodeCommand.Source
}

$assembler = Join-Path $PSScriptRoot 'assemble-author-package.cjs'
$result = (& $Node $assembler $configPath 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0) { throw "Author package assembly failed: $result" }
Write-Output $result
