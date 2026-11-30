$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$scratch=[IO.Path]::GetFullPath((Join-Path $root '../.artifact-work/psi-v2'))
$excel=New-Object -ComObject Excel.Application
$excel.Visible=$false;$excel.DisplayAlerts=$false
$book=$null;$count=0
function Check($s,$cell,$expected){$actual=$s.Range($cell).Value2;if($expected -is [string]){if($actual -ne $expected){throw "$($s.Name)!$cell expected $expected got $actual"}}elseif([math]::Abs([double]$actual-[double]$expected)-gt 0.000001){throw "$($s.Name)!$cell expected $expected got $actual"};$script:count++}
function No-Errors($b){foreach($s in $b.Worksheets){try{$e=$s.UsedRange.SpecialCells(-4123,16);if($e){throw "Formula errors: $($s.Name)"}}catch [System.Runtime.InteropServices.COMException]{if($_.Exception.HResult -ne -2146827284){throw}}}}
function Date-Serial($v){[double]([datetime]::ParseExact($v,'yyyy-MM-dd',$null)-[datetime]'1899-12-30').TotalDays}
try{
 Copy-Item -LiteralPath (Join-Path $scratch 'November.xlsx') -Destination (Join-Path $scratch 'November-native.xlsx') -Force
 $book=$excel.Workbooks.Open((Join-Path $scratch 'November-native.xlsx'),0,$false);$excel.Calculation=-4135;$excel.CalculateFullRebuild()
 $s=$book.Worksheets.Item('PSI 2026-NL');$fc=$book.Worksheets.Item('销售预测')
 Check $s 'G6' 100;Check $s 'H6' 20;Check $s 'I6' 5;Check $s 'J6' 30;Check $s 'K6' 95
 Check $s 'O6' 70;Check $s 'Q6' 110;Check $s 'R6' 55;Check $s 'T6' 5;Check $s 'Y6' -145
 Check $book.Worksheets.Item('采购单详情') 'I6' 70;Check $book.Worksheets.Item('销售订单') 'I6' 50;Check $fc 'H6' 60
 $fc.Range('F6').Value2=0.0;$excel.CalculateFull();Check $s 'Q6' 50
 $fc.Range('F6').Value2=0.5;$book.Worksheets.Item('采购单详情').Range('H6').ClearContents()|Out-Null;$excel.CalculateFull();Check $s 'O6' '缺数量';Check $s 'R6' '缺计算输入'
 $book.Worksheets.Item('采购单详情').Range('H6').Value2=30.0;$excel.CalculateFull();No-Errors $book;$book.Close($false);$book=$null
 Copy-Item -LiteralPath (Join-Path $scratch 'December-ui.xlsx') -Destination (Join-Path $scratch 'December-native.xlsx') -Force
 $book=$excel.Workbooks.Open((Join-Path $scratch 'December-native.xlsx'),0,$false);$excel.CalculateFullRebuild();$s=$book.Worksheets.Item('PSI 2026-NL');$fin=$book.Worksheets.Item('财务库存')
 Check $s 'K6' 95;Check $s 'N6' 95;Check $s 'O6' 7;Check $s 'Q6' 10;Check $s 'R6' 92
 $row=8;$fin.Cells.Item($row,1).Value2=(Date-Serial '2026-11-30');$fin.Cells.Item($row,2).Value2='NL';$fin.Cells.Item($row,3).Value2='W72';$fin.Cells.Item($row,4).Value2='TEST-SKU';$fin.Cells.Item($row,5).Value2=90.0
 $excel.CalculateFull();Check $s 'N6' 90;Check $s 'R6' 87;Check $s 'K6' 95;Check $s 'L6' 90;Check $s 'M6' 5
 $fin.Range('A8:F8').ClearContents()|Out-Null;$book.Worksheets.Item('参数').Range('B9').Value2=$false;$excel.CalculateFull();Check $s 'N6' '缺期初财务库存'
 $book.Worksheets.Item('参数').Range('B9').Value2=$true;$excel.CalculateFull();Check $s 'N6' 95
 $book.Worksheets.Item('参数').Range('B11').Value2=$false
 $moves=$book.Worksheets.Item('出入库单据');$moves.Range('C6:C11').Value2=(Date-Serial '2026-11-01');$excel.CalculateFull();Check $s 'O6' '待出入库数据'
 $moves.Range('C10').Value2=(Date-Serial '2026-12-01');$moves.Range('C11').Value2=(Date-Serial '2026-12-31');$excel.CalculateFull();No-Errors $book;$book.Close($false);$book=$null
 $final=Join-Path $root 'outputs/psi-management-v2/PSI_202611_财务基准.xlsx';$book=$excel.Workbooks.Open($final,0,$false);$excel.CalculateFullRebuild();No-Errors $book
 $sum=0.0;foreach($sheet in $book.Worksheets){if($sheet.Name -match '^PSI \d{4}-' -and $sheet.Name -notmatch 'overview$'){$sum+=[double]$excel.WorksheetFunction.Sum($sheet.Range('G6:G'+$sheet.UsedRange.Rows.Count))}}
 if([math]::Abs($sum-534.379213)-gt 0.000001){throw "Financial total mismatch $sum"}
 $count++;$book.Save();$book.Close($false);$book=$null
 Write-Output "Native Excel checks passed: $count; real financial opening total $sum MW; no formula errors."
}finally{if($book){$book.Close($false)};$excel.Quit();[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel);[GC]::Collect();[GC]::WaitForPendingFinalizers()}
