[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Package,
    [Parameter(Mandatory = $true)][string]$Report,
    [string]$Node,
    [string]$NodeModules
)

$ErrorActionPreference = 'Stop'
if (-not $Node) {
    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    if (-not $nodeCommand) { throw 'Node.js was not found. Pass -Node from codex_app__load_workspace_dependencies.' }
    $Node = $nodeCommand.Source
}
if ($NodeModules) { $env:NODE_PATH = $NodeModules }
$script = Join-Path $PSScriptRoot 'lint-author-package.cjs'
$result = (& $Node $script (Resolve-Path -LiteralPath $Package).Path ([System.IO.Path]::GetFullPath($Report)) 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0) { throw "HTML author package check failed: $result" }
Write-Output $result
