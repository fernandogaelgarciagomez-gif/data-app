param([string]$doc, [string]$pdf)
$w = New-Object -ComObject Word.Application
$w.Visible = $false
try {
  $d = $w.Documents.Open($doc)
  foreach ($t in $d.TablesOfContents) { $t.Update() }
  $d.Fields.Update() | Out-Null
  $d.Repaginate()
  "PAGINAS: " + $d.ComputeStatistics(2)
  $d.Save()
  if ($pdf) { $d.ExportAsFixedFormat($pdf, 17) }
  $d.Close($false)
} finally { $w.Quit() }
