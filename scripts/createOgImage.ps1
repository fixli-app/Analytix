Add-Type -AssemblyName System.Drawing

$bitmap = New-Object System.Drawing.Bitmap(1200, 630)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$graphics.Clear([System.Drawing.Color]::FromArgb(248, 250, 247))

$navyGreen = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(32, 61, 53))
$accentGreen = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(74, 128, 99))
$paper = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 255, 255))
$gridA = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(238, 242, 239))
$gridB = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(250, 251, 249))
$line = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(210, 220, 214))

$graphics.FillRectangle($navyGreen, 0, 0, 430, 630)

$brandFont = New-Object System.Drawing.Font('Segoe UI', 34, ([System.Drawing.FontStyle]::Bold))
$titleFont = New-Object System.Drawing.Font('Segoe UI', 54, ([System.Drawing.FontStyle]::Bold))
$subFont = New-Object System.Drawing.Font('Segoe UI', 22, ([System.Drawing.FontStyle]::Regular))
$smallFont = New-Object System.Drawing.Font('Segoe UI', 16, ([System.Drawing.FontStyle]::Bold))

$graphics.DrawString('MeanStat', $brandFont, [System.Drawing.Brushes]::White, 54, 42)
$eyebrowBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(190, 211, 200))
$graphics.DrawString('STATISTICAL WORKSPACE', $smallFont, $eyebrowBrush, 54, 116)
$graphics.DrawString('Make the next', $titleFont, [System.Drawing.Brushes]::White, 54, 168)
$graphics.DrawString('decision with', $titleFont, [System.Drawing.Brushes]::White, 54, 236)
$graphics.DrawString('clearer data.', $titleFont, [System.Drawing.Brushes]::White, 54, 304)
$graphics.DrawString('Local-first analysis', $subFont, $eyebrowBrush, 54, 430)
$graphics.DrawString('and quality tools', $subFont, $eyebrowBrush, 54, 466)

$graphics.FillRectangle($paper, 486, 86, 650, 470)
$graphics.FillRectangle($accentGreen, 486, 86, 650, 54)
$graphics.DrawString('MeanStat Worksheet', $smallFont, [System.Drawing.Brushes]::White, 510, 105)

for ($row = 0; $row -lt 7; $row++) {
  for ($column = 0; $column -lt 8; $column++) {
    $x = 508 + ($column * 75)
    $y = 160 + ($row * 52)
    $brush = if ($row % 2 -eq 0) { $gridA } else { $gridB }
    $graphics.FillRectangle($brush, $x, $y, 72, 48)
    $graphics.DrawRectangle($line, $x, $y, 72, 48)
  }
}

$chartPen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(74, 128, 99), 5)
$chartPoints = @(
  [System.Drawing.Point]::new(520, 418),
  [System.Drawing.Point]::new(590, 392),
  [System.Drawing.Point]::new(660, 405),
  [System.Drawing.Point]::new(730, 344),
  [System.Drawing.Point]::new(800, 356),
  [System.Drawing.Point]::new(870, 318),
  [System.Drawing.Point]::new(940, 334),
  [System.Drawing.Point]::new(1010, 286),
  [System.Drawing.Point]::new(1080, 298)
)
$graphics.DrawLines($chartPen, $chartPoints)

foreach ($point in $chartPoints) {
  $graphics.FillEllipse($accentGreen, $point.X - 5, $point.Y - 5, 10, 10)
}

$output = Join-Path $PSScriptRoot '..\public\meanstat-og.png'
$bitmap.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)

$chartPen.Dispose()
$line.Dispose()
$gridB.Dispose()
$gridA.Dispose()
$paper.Dispose()
$accentGreen.Dispose()
$navyGreen.Dispose()
$graphics.Dispose()
$bitmap.Dispose()

Write-Output $output
