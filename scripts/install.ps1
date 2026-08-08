[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Destination,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$sourceRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\skills'))
$destinationRoot = [System.IO.Path]::GetFullPath($Destination)
New-Item -ItemType Directory -Path $destinationRoot -Force | Out-Null

foreach ($skill in Get-ChildItem -LiteralPath $sourceRoot -Directory) {
    $target = Join-Path $destinationRoot $skill.Name
    if (Test-Path -LiteralPath $target) {
        if (-not $Force) { throw "Skill already exists: $target. Re-run with -Force to update it." }
        foreach ($item in Get-ChildItem -LiteralPath $skill.FullName -Force) {
            Copy-Item -LiteralPath $item.FullName -Destination $target -Recurse -Force
        }
    } else {
        Copy-Item -LiteralPath $skill.FullName -Destination $destinationRoot -Recurse
    }
    Write-Output "Installed $($skill.Name) -> $target"
}
