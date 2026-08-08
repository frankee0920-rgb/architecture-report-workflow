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
$shared = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\html-presentation-authoring\scripts\prepare-author-package.ps1'))
if (-not (Test-Path -LiteralPath $shared -PathType Leaf)) {
    throw 'html-presentation-authoring is missing; reinstall or restore the shared HTML skill.'
}

& $shared @PSBoundParameters
