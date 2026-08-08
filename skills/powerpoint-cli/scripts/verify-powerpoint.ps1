[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Pptx,
    [Parameter(Mandatory = $true)][string]$Pdf,
    [Parameter(Mandatory = $true)][string]$Report
)

$ErrorActionPreference = 'Stop'
$pptxPath = (Resolve-Path -LiteralPath $Pptx).Path
$pdfPath = [System.IO.Path]::GetFullPath($Pdf)
$reportPath = (Resolve-Path -LiteralPath $Report).Path
$app = $null
$presentation = $null

try {
    $app = New-Object -ComObject PowerPoint.Application
    $presentation = $app.Presentations.Open($pptxPath, $true, $false, $false)
    $slideCount = $presentation.Slides.Count
    $widthPoints = $presentation.PageSetup.SlideWidth
    $heightPoints = $presentation.PageSetup.SlideHeight
    $shapeCount = 0
    $textShapeCount = 0
    $pictureCount = 0
    foreach ($slide in $presentation.Slides) {
        $shapeCount += $slide.Shapes.Count
        foreach ($shape in $slide.Shapes) {
            if ($shape.Type -eq 11 -or $shape.Type -eq 13) { $pictureCount++ }
            if ($shape.HasTextFrame -eq -1 -and $shape.TextFrame.HasText -eq -1) { $textShapeCount++ }
        }
    }
    $presentation.SaveAs($pdfPath, 32)
    if (-not (Test-Path -LiteralPath $pdfPath -PathType Leaf)) { throw "PowerPoint did not create PDF: $pdfPath" }

    $data = Get-Content -Raw -Encoding UTF8 -LiteralPath $reportPath | ConvertFrom-Json
    if ($data.slideCount -ne $slideCount) { throw "PowerPoint slide count mismatch: expected $($data.slideCount), actual $slideCount" }
    $data.verified = $true
    $data.pdf = $pdfPath
    $data | Add-Member -NotePropertyName powerPointReadback -NotePropertyValue ([pscustomobject]@{
        slideCount = $slideCount
        widthPoints = $widthPoints
        heightPoints = $heightPoints
        ratio = $widthPoints / $heightPoints
        shapeCount = $shapeCount
        textShapeCount = $textShapeCount
        pictureCount = $pictureCount
    }) -Force
    [System.IO.File]::WriteAllText($reportPath, (($data | ConvertTo-Json -Depth 100) + "`n"), [System.Text.UTF8Encoding]::new($false))
    Write-Output ($data | ConvertTo-Json -Depth 100 -Compress)
}
finally {
    if ($presentation) { $presentation.Close() }
    if ($app) { $app.Quit() }
    if ($presentation) { [void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($presentation) }
    if ($app) { [void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($app) }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
