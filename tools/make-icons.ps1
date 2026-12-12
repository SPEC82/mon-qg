# Génère les icônes PNG de l'appli : fond sombre, lettres « QG » blanches.
# À relancer seulement si tu veux changer l'icône.
# Fenêtre : PowerShell, dans le dossier mon-qg :
#   powershell -ExecutionPolicy Bypass -File tools/make-icons.ps1

Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $outDir | Out-Null

# Couleurs (modifiables)
$background = [System.Drawing.Color]::FromArgb(28, 28, 30)
$foreground = [System.Drawing.Brushes]::White
$text = 'QG'

# Dessine une icône carrée de $size pixels.
# $textWidthRatio : largeur du texte par rapport à l'icône (plus petit = plus de marge).
function New-Icon([int]$size, [double]$textWidthRatio, [string]$fileName) {
    $bitmap = New-Object System.Drawing.Bitmap $size, $size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear($background)

    $family = New-Object System.Drawing.FontFamily 'Segoe UI'
    $style = [int][System.Drawing.FontStyle]::Bold
    $origin = New-Object System.Drawing.PointF 0, 0
    $format = [System.Drawing.StringFormat]::GenericTypographic

    # Mesure le texte à une taille de référence, puis calcule la bonne taille
    $probe = New-Object System.Drawing.Drawing2D.GraphicsPath
    $probe.AddString($text, $family, $style, 100, $origin, $format)
    $emSize = 100 * ($size * $textWidthRatio) / $probe.GetBounds().Width

    # Trace le texte, puis le centre exactement
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddString($text, $family, $style, [float]$emSize, $origin, $format)
    $bounds = $path.GetBounds()
    $matrix = New-Object System.Drawing.Drawing2D.Matrix
    $matrix.Translate(($size - $bounds.Width) / 2 - $bounds.X, ($size - $bounds.Height) / 2 - $bounds.Y)
    $path.Transform($matrix)
    $graphics.FillPath($foreground, $path)

    $bitmap.Save((Join-Path $outDir $fileName), [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bitmap.Dispose()
    Write-Output "Créé : icons/$fileName"
}

New-Icon 512 0.56 'icon-512.png'
New-Icon 192 0.56 'icon-192.png'
New-Icon 180 0.56 'apple-touch-icon.png'      # icône de l'écran d'accueil iPhone
New-Icon 512 0.42 'icon-maskable-512.png'     # version avec plus de marge (Android)
