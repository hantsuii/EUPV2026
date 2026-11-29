$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$outputPath=Join-Path $root 'outputs/psi-management/PSI_202611_模板.xlsx'
$excel=New-Object -ComObject Excel.Application
$excel.Visible=$false;$excel.DisplayAlerts=$false
$book=$null
try {
 $book=$excel.Workbooks.Open($outputPath,0,$false)
 $excel.CalculateFullRebuild()
 $found=[System.Collections.Generic.List[string]]::new()
 foreach($sheet in $book.Worksheets){
  try { $errors=$sheet.UsedRange.SpecialCells(-4123,16);if($errors){$found.Add("$($sheet.Name): $($errors.Address())")} }
  catch [System.Runtime.InteropServices.COMException] { if($_.Exception.HResult -ne -2146827284){throw} }
 }
 if($found.Count){throw ($found -join '; ')}
 $expected=@{'PSI 2026-NL'=355;'PSI 2026-UK'=48;'PSI 2026-ES'=19;'PSI 2026-overview'=371}
 foreach($name in $expected.Keys){
  $sheet=$book.Worksheets.Item($name)
  $count=[int]$excel.WorksheetFunction.CountA($sheet.Range("G6:G$($sheet.UsedRange.Rows.Count)"))
  if($count -ne $expected[$name]){throw "Directory mismatch $name $count"}
 }
 $book.Save()
 Write-Output 'Final template: native Excel recalculated; no formula errors; country and overview counts match reference.'
} finally {if($book){$book.Close($false)};$excel.Quit();[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel);[GC]::Collect();[GC]::WaitForPendingFinalizers()}
