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

function Get-RelativeError([double]$Actual, [double]$Expected) {
    if ($Expected -le 0) { return [double]::PositiveInfinity }
    return [Math]::Abs($Actual - $Expected) / $Expected
}

function Write-Report($Data) {
    [System.IO.File]::WriteAllText($reportPath, (($Data | ConvertTo-Json -Depth 100) + "`n"), [System.Text.UTF8Encoding]::new($false))
}

try {
    $data = Get-Content -Raw -Encoding UTF8 -LiteralPath $reportPath | ConvertFrom-Json
    $data.verified = $false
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

    if ($data.slideCount -ne $slideCount) { throw "PowerPoint slide count mismatch: expected $($data.slideCount), actual $slideCount" }

    $tolerance = if ($data.aspectPolicy -and $data.aspectPolicy.tolerance) { [double]$data.aspectPolicy.tolerance } else { 0.01 }
    $issues = [System.Collections.Generic.List[object]]::new()
    $checked = 0
    foreach ($mapping in @($data.imageMappings)) {
        $checked++
        $slide = $presentation.Slides.Item([int]$mapping.pageIndex)
        $picture = $null
        foreach ($shape in $slide.Shapes) {
            if (($shape.Type -eq 11 -or $shape.Type -eq 13) -and $shape.Name -eq $mapping.objectName) {
                $picture = $shape
                break
            }
        }
        if (-not $picture) {
            $issues.Add([pscustomobject]@{ pageIndex = $mapping.pageIndex; objectName = $mapping.objectName; issue = 'picture-not-found' })
            continue
        }

        $actualRatio = [double]$picture.Width / [double]$picture.Height
        $expectedRatio = [double]$mapping.expectedShapeRatio
        if ((Get-RelativeError $actualRatio $expectedRatio) -gt $tolerance) {
            $issues.Add([pscustomobject]@{
                pageIndex = $mapping.pageIndex; objectName = $mapping.objectName; mode = $mapping.mode
                issue = 'aspect-ratio-mismatch'; expectedRatio = $expectedRatio; actualRatio = $actualRatio
            })
        }

        $crop = [pscustomobject]@{
            left = [double]$picture.PictureFormat.CropLeft
            right = [double]$picture.PictureFormat.CropRight
            top = [double]$picture.PictureFormat.CropTop
            bottom = [double]$picture.PictureFormat.CropBottom
        }
        $hasCrop = @($crop.left, $crop.right, $crop.top, $crop.bottom) | Where-Object { [Math]::Abs($_) -gt 0.01 }
        if ($mapping.mode -eq 'contain' -and $hasCrop.Count -gt 0) {
            $issues.Add([pscustomobject]@{ pageIndex = $mapping.pageIndex; objectName = $mapping.objectName; mode = $mapping.mode; issue = 'unexpected-crop'; crop = $crop })
        }
        if ($mapping.mode -eq 'cover' -and $mapping.expectCrop -and $hasCrop.Count -eq 0) {
            $issues.Add([pscustomobject]@{ pageIndex = $mapping.pageIndex; objectName = $mapping.objectName; mode = $mapping.mode; issue = 'expected-crop-missing'; crop = $crop })
        }
    }

    $data | Add-Member -NotePropertyName aspectValidation -NotePropertyValue ([pscustomobject]@{
        checked = $checked
        passed = $issues.Count -eq 0
        tolerance = $tolerance
        issues = @($issues)
    }) -Force
    $data | Add-Member -NotePropertyName powerPointReadback -NotePropertyValue ([pscustomobject]@{
        slideCount = $slideCount
        widthPoints = $widthPoints
        heightPoints = $heightPoints
        ratio = $widthPoints / $heightPoints
        shapeCount = $shapeCount
        textShapeCount = $textShapeCount
        pictureCount = $pictureCount
    }) -Force

    if ($issues.Count -gt 0) {
        Write-Report $data
        throw "PowerPoint image aspect validation failed for $($issues.Count) object(s)."
    }

    $presentation.SaveAs($pdfPath, 32)
    if (-not (Test-Path -LiteralPath $pdfPath -PathType Leaf)) { throw "PowerPoint did not create PDF: $pdfPath" }
    $data.verified = $true
    $data.pdf = $pdfPath
    Write-Report $data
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
