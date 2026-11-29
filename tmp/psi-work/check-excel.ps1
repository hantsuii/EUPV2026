$ErrorActionPreference = 'Stop'
$taskRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$testPath = Join-Path $PSScriptRoot 'test-calculation.xlsx'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'test-blank.xlsx') -Destination $testPath -Force
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
$book = $null
$checks = [System.Collections.Generic.List[string]]::new()
function Put-Row($sheet, [int]$row, [object[]]$values) {
    for ($c = 0; $c -lt $values.Count; $c++) {
        if ($null -eq $values[$c]) { $sheet.Cells.Item($row,$c+1).ClearContents() | Out-Null }
        elseif ($values[$c] -is [string]) { $sheet.Cells.Item($row,$c+1).Value2 = [string]$values[$c] }
        else { $sheet.Cells.Item($row,$c+1).Value2 = [double]$values[$c] }
    }
}
function Serial([string]$date) { return [double]([datetime]::ParseExact($date,'yyyy-MM-dd',$null)-[datetime]'1899-12-30').TotalDays }
function Check($sheet,[string]$cell,$expected,[string]$description) {
    $actual = $sheet.Range($cell).Value2
    if ($expected -is [string]) { if ($actual -ne $expected) { throw "$description ($cell): expected $expected, got $actual" } }
    elseif ([math]::Abs([double]$actual-[double]$expected) -gt 0.000001) { throw "$description ($cell): expected $expected, got $actual" }
    $checks.Add($description)
}
try {
    $book = $excel.Workbooks.Open($testPath,0,$false)
    $excel.Calculation = -4135
    $nl=$book.Worksheets.Item('PSI 2026-NL');$es=$book.Worksheets.Item('PSI 2026-ES');$overview=$book.Worksheets.Item('PSI 2026-overview')
    $finance=$book.Worksheets.Item('财务库存');$moves=$book.Worksheets.Item('出入库单据');$po=$book.Worksheets.Item('采购单详情');$so=$book.Worksheets.Item('销售订单');$fc=$book.Worksheets.Item('销售预测');$params=$book.Worksheets.Item('参数')
    Put-Row $nl 6 @('NL','NL','W72','TCL','Test model','Test item','TEST-SKU',450)
    Put-Row $es 6 @('ES','Spain','W79','TCL','Test model','Test item','TEST-SKU',450)
    Put-Row $overview 6 @('ALL','ALL','ALL','TCL','Test model','Test item','TEST-SKU',450)
    Put-Row $finance 6 @((Serial '2026-10-31'),'NL','NL','W72','TEST-SKU',100,'件')
    Put-Row $finance 7 @((Serial '2026-11-30'),'NL','NL','W72','TEST-SKU',95,'件')
    Put-Row $finance 8 @((Serial '2026-12-31'),'NL','NL','W72','TEST-SKU',50,'件')
    Put-Row $finance 9 @((Serial '2026-10-31'),'ES','Spain','W79','TEST-SKU',40,'件')
    Put-Row $finance 10 @((Serial '2026-11-30'),'ES','Spain','W79','TEST-SKU',35,'件')
    Put-Row $finance 11 @((Serial '2026-12-31'),'ES','Spain','W79','TEST-SKU',35,'件')
    Put-Row $moves 6 @('IN',1,(Serial '2026-11-01'),'NL','NL','W72','TEST-SKU','入库',20,'已确认','件')
    Put-Row $moves 7 @('TR-IN',1,(Serial '2026-11-10'),'NL','NL','W72','TEST-SKU','调入',7,'已确认','件')
    Put-Row $moves 8 @('TR-OUT',1,(Serial '2026-11-12'),'NL','NL','W72','TEST-SKU','调出',2,'已确认','件')
    Put-Row $moves 9 @('OUT',1,(Serial '2026-11-30'),'NL','NL','W72','TEST-SKU','出库',30,'已确认','件')
    Put-Row $moves 10 @('PENDING',1,(Serial '2026-11-20'),'NL','NL','W72','TEST-SKU','出库',99,'未确认','件')
    Put-Row $moves 11 @('OLD',1,(Serial '2026-10-31'),'NL','NL','W72','TEST-SKU','入库',999,'已确认','件')
    Put-Row $moves 12 @('FUTURE',1,(Serial '2026-12-01'),'NL','NL','W72','TEST-SKU','入库',999,'已确认','件')
    Put-Row $moves 13 @('TR-IN',2,(Serial '2026-11-12'),'ES','Spain','W79','TEST-SKU','调入',2,'已确认','件')
    Put-Row $moves 14 @('TR-OUT',2,(Serial '2026-11-10'),'ES','Spain','W79','TEST-SKU','调出',7,'已确认','件')
    Put-Row $po 6 @('PO-DEC',1,(Serial '2026-12-01'),'NL','NL','W72','TEST-SKU',100,30,$null,'有效','件')
    $po.Range('J6').Formula = '=IF(G6="","",IF(AND(ISNUMBER(H6),ISNUMBER(I6)),MAX(0,H6-I6),"缺数量"))'
    Put-Row $po 7 @('PO-NOV',1,(Serial '2026-11-20'),'NL','NL','W72','TEST-SKU',999,0,$null,'有效','件')
    $po.Range('J7').Formula = '=IF(G7="","",IF(AND(ISNUMBER(H7),ISNUMBER(I7)),MAX(0,H7-I7),"缺数量"))'
    Put-Row $so 6 @('SO-DEC',1,(Serial '2026-12-01'),'NL','NL','W72','TEST-SKU',80,30,$null,'有效','件')
    $so.Range('J6').Formula = '=IF(G6="","",IF(AND(ISNUMBER(H6),ISNUMBER(I6)),MAX(0,H6-I6),"缺数量"))'
    Put-Row $so 7 @('SO-JAN',1,(Serial '2027-01-01'),'NL','NL','W72','TEST-SKU',200,0,$null,'有效','件')
    $so.Range('J7').Formula = '=IF(G7="","",IF(AND(ISNUMBER(H7),ISNUMBER(I7)),MAX(0,H7-I7),"缺数量"))'
    Put-Row $fc 6 @((Serial '2026-12-01'),'NL','NL','W72','TEST-SKU',100,'件',0.5,1.2)
    Put-Row $fc 7 @((Serial '2027-01-01'),'NL','NL','W72','TEST-SKU',0,'件',$null,$null)
    $excel.CalculateFullRebuild()
    Check $nl 'I6' 100 'Prior month-end baseline'
    Check $nl 'J6' 20 'Receipt dates and confirmation status'
    Check $nl 'K6' 5 'Signed transfer net'
    Check $nl 'L6' 0 'No current-month outstanding PO supply'
    Check $nl 'N6' 30 'Confirmed current outbound only'
    Check $nl 'R6' 95 'Current closing stock'
    Check $nl 'T6' 0 'Current financial reconciliation'
    Check $po 'J6' 70 'PO remaining quantity'
    Check $so 'J6' 50 'Full outstanding sales order quantity'
    Check $fc 'J6' 60 'Forecast probability and correction algorithm'
    Check $nl 'U6' 95 'Next opening links calculated closing'
    Check $nl 'X6' 70 'Future PO supply by expected receipt month'
    Check $nl 'AC6' 110 'Orders plus calculated forecast'
    Check $nl 'AD6' 55 'Future calculated closing'
    Check $nl 'AF6' 5 'Independent financial variance'
    Check $nl 'AP6' -145 'Negative stock stays visible'
    Check $nl 'AR6' '待对账' 'Missing financial stock stays unreconciled'
    Check $overview 'R6' 130 'Country stock sums without duplicate SKU counting'
    Check $overview 'K6' 0 'Cross-country transfers cancel in overview'
    Check $overview 'AD6' 90 'Overview future stock links country calculations'
    Check $overview 'AF6' 5 'Overview financial variance'
    Check $nl 'AG4' (Serial '2027-01-01') 'Rolling months cross year boundary'
    $fc.Range('H6').Value2=0.0;$excel.CalculateFull()
    Check $fc 'J6' 0 'Zero probability is preserved'
    Check $nl 'AC6' 50 'Orders remain full at zero forecast probability'
    $fc.Range('H6').Value2=0.5
    $params.Range('B4').Value2='max';$excel.CalculateFull()
    Check $nl 'AC6' 60 'Optional alternative demand mode recalculates'
    $params.Range('B4').Value2='add'
    $finance.Range('F6').ClearContents() | Out-Null;$excel.CalculateFull()
    Check $nl 'I6' '缺财务数量' 'Blank financial quantity is not zero stock'
    Check $overview 'R6' '缺明细输入' 'Incomplete details cannot understate overview'
    $finance.Range('F6').Value2=100.0
    $po.Range('I6').ClearContents() | Out-Null;$excel.CalculateFull()
    Check $nl 'X6' '缺数量' 'Missing PO received quantity stays visible'
    Check $nl 'AD6' '缺计算输入' 'Supply missing input propagates'
    $po.Range('I6').Value2=30.0
    $fc.Range('F6').ClearContents() | Out-Null;$excel.CalculateFull()
    Check $nl 'AB6' '缺预测数量' 'Missing raw forecast stays visible'
    $fc.Range('F6').Value2=100.0
    $moves.Range('I6').ClearContents() | Out-Null;$excel.CalculateFull()
    Check $nl 'J6' '缺单据数量' 'Missing confirmed movement quantity stays visible'
    $moves.Range('I6').Value2=20.0
    $finance.Range('F8').Value2=0.0;$excel.CalculateFull()
    Check $nl 'AE6' 0 'Explicit zero financial inventory is preserved'
    Check $nl 'AF6' 55 'Zero financial inventory still reconciles'
    $finance.Range('F8').Value2=50.0
    Put-Row $finance 12 @((Serial '2026-11-15'),'NL','NL','W72','TEST-SKU',80,'件')
    $params.Range('B3').Value2=(Serial '2026-11-15');$excel.CalculateFull()
    Check $nl 'R6' 50 'Snapshot mode counts only next-day onward transactions'
    $params.Range('B3').Value2=(Serial '2026-10-31');$excel.CalculateFull()
    $book.Save()
    $book.Close($false);$book=$null
    $yearBook=$excel.Workbooks.Open((Join-Path $PSScriptRoot 'test-year.xlsx'),0,$true)
    Check $yearBook.Worksheets.Item('PSI 2027-NL') 'I4' (Serial '2027-01-01') 'Generated year and month headers'
    $yearBook.Close($false)
    $result=[ordered]@{passed=$checks.Count;checks=$checks;engine='Microsoft Excel COM';sample='tmp/psi-work/test-calculation.xlsx'}
    $result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'excel-checks.json') -Encoding utf8
    Write-Output "Excel checks passed: $($checks.Count)"
} finally {
    if($book){$book.Close($false)}
    $excel.Quit()
    [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
    [GC]::Collect();[GC]::WaitForPendingFinalizers()
}
