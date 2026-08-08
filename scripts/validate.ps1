[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$skillsRoot = Join-Path $repoRoot 'skills'
$expected = @('architecture-report-planner', 'html-presentation-authoring', 'indesign-cli', 'powerpoint-cli')

foreach ($name in $expected) {
    $skillRoot = Join-Path $skillsRoot $name
    $skillFile = Join-Path $skillRoot 'SKILL.md'
    $agentFile = Join-Path $skillRoot 'agents\openai.yaml'
    if (-not (Test-Path -LiteralPath $skillFile -PathType Leaf)) { throw "Missing SKILL.md: $name" }
    if (-not (Test-Path -LiteralPath $agentFile -PathType Leaf)) { throw "Missing agents/openai.yaml: $name" }
    $content = Get-Content -Raw -Encoding UTF8 -LiteralPath $skillFile
    if ($content -notmatch "(?s)^---\s*\r?\nname:\s*$([regex]::Escape($name))\s*\r?\ndescription:\s*.+?\r?\n---") {
        throw "Invalid SKILL.md frontmatter: $name"
    }
    Write-Output "Validated skill metadata: $name"
}

$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    foreach ($script in Get-ChildItem -LiteralPath $skillsRoot -Recurse -Filter '*.cjs') {
        & $node.Source --check $script.FullName
        if ($LASTEXITCODE -ne 0) { throw "Node syntax validation failed: $($script.FullName)" }
        Write-Output "Validated Node syntax: $($script.FullName)"
    }
    $geometryTest = Join-Path $skillsRoot 'powerpoint-cli\scripts\test-image-geometry.cjs'
    & $node.Source $geometryTest
    if ($LASTEXITCODE -ne 0) { throw 'PowerPoint image geometry tests failed.' }
} else {
    Write-Warning 'Node.js was not found; skipped .cjs syntax checks.'
}

Write-Output 'Repository validation passed.'
