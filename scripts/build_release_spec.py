"""Build the current release amendment while preserving the full historical specification."""
from pathlib import Path
import json
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

PROJECT = Path(__file__).resolve().parents[1]
OUT = PROJECT / 'specifications' / '產科三模組正式發行_變更與驗收規格_v1.4.docx'
MODULES = json.loads((PROJECT / 'src/modules.json').read_text())
doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
sec.top_margin = sec.bottom_margin = Inches(.68)
sec.left_margin = sec.right_margin = Inches(.75)

def font(run, size=10.5, bold=False, color='000000'):
    run.font.name = 'Noto Sans CJK TC'
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = RGBColor.from_string(color)
    fonts = run._element.get_or_add_rPr().get_or_add_rFonts()
    for key in ('ascii', 'hAnsi', 'eastAsia', 'cs'):
        fonts.set(qn('w:' + key), 'Noto Sans CJK TC')

for name, size in [('Normal', 10.5), ('Title', 22), ('Subtitle', 11), ('Heading 1', 15), ('Heading 2', 12)]:
    style = doc.styles[name]
    style.font.name = 'Noto Sans CJK TC'
    style.font.size = Pt(size)
    style.font.color.rgb = RGBColor(0, 0, 0)
    style.font.italic = False
    style.paragraph_format.line_spacing = Pt(16 if name == 'Normal' else size + 7)
    style.paragraph_format.space_after = Pt(7)
    style.paragraph_format.widow_control = True
    if name.startswith('Heading'):
        style.paragraph_format.space_before = Pt(12)
        style.paragraph_format.keep_with_next = True

def p(text, style=None):
    return doc.add_paragraph(text, style)

def h(text):
    doc.add_heading(text, 1)

p('產科三模組正式發行規格', 'Title')
p('版本變更與階段驗收  v1.4  更新日期 2026 年 11 月 30 日', 'Subtitle')
p('本次公開網站保留胎位辨識、分娩機轉與胎心率情境觀察，移除四段觸診與胎心監測。原三個練習網址沿用，分別製作下方附中文名稱的 QR code。此規格補充既有七十章完整製作規格；目前公開範圍以本版為準，舊版觸診章節保留作為歷史記錄。本版依新提供的兩張參考圖，修正為會恢復的變異性減速，取代 v1.3 的持續低心率設定；詳見第三與第四頁。')
h('公開模組與網址')
table = doc.add_table(rows=1, cols=2)
table.alignment = WD_TABLE_ALIGNMENT.CENTER
table.autofit = False
widths = [2.3, 4.7]
for i, width in enumerate(widths):
    table.columns[i].width = Inches(width)
for cell, text in zip(table.rows[0].cells, ['教學名稱', '入口參數']):
    cell.text = text
for module in MODULES:
    cells = table.add_row().cells
    cells[0].text = module['qrName']
    cells[1].text = '?module=' + module['id']
props = table._tbl.tblPr
borders = OxmlElement('w:tblBorders')
for edge in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
    item = OxmlElement('w:' + edge)
    for key, val in [('val', 'single'), ('sz', '5'), ('color', 'D9D9D9')]:
        item.set(qn('w:' + key), val)
    borders.append(item)
props.append(borders)
for row_index, row in enumerate(table.rows):
    row._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
    if row_index == 0:
        row._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
    for col_index, cell in enumerate(row.cells):
        cell.width = Inches(widths[col_index])
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        cell_props = cell._tc.get_or_add_tcPr()
        shade = OxmlElement('w:shd')
        shade.set(qn('w:fill'), '243746' if row_index == 0 else ('F2F5F7' if row_index % 2 == 0 else 'FFFFFF'))
        cell_props.append(shade)
        margins = OxmlElement('w:tcMar')
        for edge in ['top', 'bottom', 'start', 'end']:
            margin = OxmlElement('w:' + edge)
            margin.set(qn('w:w'), '110')
            margin.set(qn('w:type'), 'dxa')
            margins.append(margin)
        cell_props.append(margins)
        for paragraph in cell.paragraphs:
            paragraph.paragraph_format.space_after = Pt(2)
            paragraph.paragraph_format.line_spacing = Pt(16)
            for run in paragraph.runs:
                font(run, bold=row_index == 0, color='FFFFFF' if row_index == 0 else '000000')
p('正式網站 https://changyi123456.github.io/obstetric-learning/').paragraph_format.space_before = Pt(8)
p('模組總覽沿用 ?module=all。網站導覽、入口清單與 QR 名稱共用 src/modules.json。')
h('移除範圍與相容處理')
p('首頁與頂端導覽只顯示三個主題。移除觸診頁面、專用互動程式、樣式、Blender 重建腳本、觸診模型及第四張公開 QR，不讓撤下內容繼續出現在發行包。胎心率情境仍使用自己的產房模型與人物來源。')
p('舊 ?module=palpation 與未知模組值改為 ?module=all，顯示三模組總覽；保留其餘三個深層網址與胎心率曲線入口。撤下動作不刪除瀏覽器內的學習紀錄。')
h('製作資料保存')
p('觸診專用資料封存在本機新版資料夾內的「封存_四段觸診_2026-11-02」，保留原路徑結構與 SHA-256 校驗。Git 既有歷史與完整規格 v1.1 保留；封存內容不隨本次網站發行。')

doc.add_page_break()
h('階段製作與驗收流程')
for text in [
    '第一階段 核對撤下範圍。先封存觸診專用原始碼、模型、來源清冊與舊 QR；逐檔比對校驗，再從公開來源移除。保留三個現有模組的模型與學習內容。',
    '第二階段 修改入口。首頁、頂端導覽及說明改為三模組；舊觸診網址改回總覽。檢查深層連結、重新整理、首頁切換與學習進度，避免連到已移除頁面。',
    '第三階段 本機驗證。執行現有相關單元測試、TypeScript 與 GitHub Pages 子目錄建置。檢查產物不含觸診程式、模型或第四張 QR；瀏覽器確認三個模型載入，主要按鈕可操作，主控台沒有相關錯誤。',
    '第四階段 上架 GitHub。推送既有 main，由既有 GitHub Actions 執行測試、建置及 Pages 部署。使用 /obstetric-learning/ 作為 base；確認部署成功後，逐一開啟正式三入口及舊觸診網址。',
    '第五階段 QR 交付。依目前三入口產生 PNG 與網址清單，逐張用獨立解碼器比對完整 HTTPS 網址，檢視中文名稱與留白，再交付三張原圖、總覽及 ZIP。正式網址不變時可沿用相同 QR 內容。',
]:
    p(text)
h('QR 圖片規格')
p('每個教學主題一張白底黑碼 PNG，下方標示「胎位辨識」「分娩機轉」「胎心率情境觀察」。採 M 錯誤更正、至少四個 QR 小方格寬的安全區、整數像素方格與 300 DPI 中繼資料；目前原圖為 1160 × 1288 像素。名稱需完整置中，不能裁掉字或把裝飾壓到方格。')
p('public/qr/links.json 僅保留三筆網址，圖片只含這三個入口。舊四張套件保留作歷史資料；本次交付檔案明確標示三模組，避免誤發已撤下的第四張圖。')
h('回歸範圍與後續維護')
p('胎位辨識需能切換教學與探索；分娩機轉需能操作播放與暫停；胎心率需能進入動態床邊情境及曲線練習。桌面與窄版檢查入口數量、可讀性、橫向溢出及模型載入；瀏覽器模擬不取代手機或平板實機試教。')
p('本次僅更新 GitHub Pages；原 Sites 網址保留先前版本，未與本次 GitHub 發行同步。若未來改帳號、儲存庫或模組參數，須重新產生及解碼核對 QR。重新啟用觸診時，應先從本機封存或 Git 歷史取回，再做獨立內容與操作驗收。')
doc.add_page_break()
h('變異性減速修正資料規格')
p('依 2026 年 11 月 30 日更正與兩張參考圖，本版以突然下降後回到原設定基線的變異性減速為目標。trace-07、trace-08、trace-09 及共用 trace-08 的床邊情境 C 全部更新。v1.3 的後段持續 85–95 bpm 設定、延長減速答案與持續低值提醒不再適用於目前案例。')
h('形狀與數值要求')
p('三個變異性案例各有 V 型尖谷、短 U 型谷底與 W 型雙谷。下降至較深谷底均少於 30 秒；事件全長 29–42 秒，深度 31–52 bpm。形狀本身不足以分類，仍須核對下降速度、持續時間及恢復。每個事件結束後回到原設定基線附近，尾端不再停留低值。')
p('V 型下降與回升不完全對稱；短 U 型保留 4 秒谷底；W 型先下降、部分回升、再降至較深谷底後恢復。W 型以較深的第二個谷底作為單一標記答案，避免兩個同深谷底造成歧義。事件前後有小幅肩峰；基線區加入可重現的平滑不規則波動。')
h('三段案例逐項設定')
p('trace-07 基線 140 bpm。V 型 0:31 開始、0:42 最低 98、1:00 恢復；短 U 型 2:57 開始、3:09–3:13 最低 93、3:34 恢復；W 型 5:02 開始、5:26 較深谷底 104、5:44 恢復。中間標記目標為宮縮 3:00 與最低點 3:09–3:13。')
p('trace-08 基線 145 bpm，情境 C 與影片共用。V 型 1:13 開始、1:24 最低 98、1:42 恢復；W 型 2:36 開始、2:45 第一谷、2:52 部分回升、3:00 較深谷底 93、3:18 恢復；短 U 型 4:30 開始、4:42–4:46 最低 104、5:07 恢復。中間谷底與宮縮高峰同為 3:00，仍不能只因對齊而判為早期。')
p('trace-09 基線 135 bpm。短 U 型 0:24 開始、0:36–0:40 最低 98、1:01 恢復；V 型 3:07 開始、3:18 最低 93、3:36 恢復；W 型 4:40 開始、5:04 較深谷底 104、5:22 恢復。三次深度、寬度與相對宮縮時間改變。')
h('來源與座標')
p('參考使用者提供的變異性減速示意圖與紙本胎監圖譜，另查 AHRQ 胎心監測名詞與 NICE NG229 1.4.21–1.4.28。波形為自行產生的合成教材，沒有轉錄臨床病人數據。縱軸保持線性；外部 TOCO 標為相對讀值，沿用共同秒數時間軸。')
p('AHRQ https://www.ahrq.gov/patient-safety/settings/labor-delivery/perinatal-care/modules/strategies/safe-electronic-tool.html')
p('NICE https://www.nice.org.uk/guidance/ng229/chapter/Recommendations')
doc.add_page_break()
h('互動紀錄與影片製作驗收')
h('曲線與床邊互動')
p('示範切換三個變異性案例均應看到三次恢復型減速；游標移到 7:00，心率回到各自設定基線附近。標記題維持中間宮縮與中間減速，以谷底平台或較深谷底前後 5 秒為容差。三個案例整段答案均為變異性減速；延長減速選項保留作為判讀干擾項，不是現有案例的答案。')
p('床邊名稱改為變異性減速 C，網址仍為 ?module=fetal-heart-rate&case=room-c。至少兩個完整事件後才符合充分觀察回饋；不再要求等待後段低心率兩分鐘。詢問、母體脈搏、宮縮成對記錄與訊號核對規則沿用。側欄、3D 螢幕、曲線與聲音使用同一資料函式。回看只到實際觀察終點。')
h('歷版紀錄相容')
p('儲存鍵沿用，內容版本升為 fhr-3 與 fhr-room-3，變異性波形版本為 variable-recovery-1。接受前兩版資料；受影響草稿與進行中的舊版測驗重新開始。保留 transient-1 與 persistent-low-1 的歷次答案和既有分數供下載，不重新改算、不列為新版完成。早期、晚期與其他模組的有效紀錄保留。')
h('一分鐘影片規格與製作流程')
p('第一步完成數據、判讀與狀態轉換測試，再以實際網頁檢查桌面及窄版。第二步使用同一 FhrSceneMonitor 與 trace-08 錄製專用監視器視窗，內容依序呈現 V 型、W 型與短 U 型，時間由 0:00 至 7:00。第三步將完整資料以約 7 倍加速壓縮到 59 秒，保留最後約 1 秒尾畫面，成片 60 秒。')
p('輸出為 MP4、1920 × 1080、30 fps、H.264 yuv420p 與 AAC 音軌。合成雙聲心音依顯示心率調整節奏，不把心音本身加速七倍；母體脈搏未量測顯示空值。畫面明示合成教學數據及縮時，沒有臨床個案錄影。新檔以變異性減速修正版命名，保留上一版影片作為歷史檔案。')
h('階段驗收與發布')
p('數據關逐小數秒核對範圍、三種形狀、急降時間、雙谷較深標記、各事件恢復與 7:00 末值。互動關確認錯誤與正確答案、重試、六題完成、舊版轉換、重新整理及回看。畫面關檢查桌面與 390 像素窄版、模型載入、控制台及橫向溢出。')
p('交付關執行測試與 GitHub Pages 子目錄建置，正常推送 main 後確認部署與正式網址；三個入口及 QR 不變。影片關檢查開頭、V 型、W 型、短 U 型與末格，核對片長、解析度及音軌，再完整解碼確認檔案可讀。原 Sites 網址未同步，正式發行以 GitHub Pages 為準。')
OUT.parent.mkdir(parents=True, exist_ok=True)
for root in (doc.styles.element, doc.element):
    for border in list(root.iter(qn('w:pBdr'))):
        border.getparent().remove(border)
doc.save(OUT)
print(OUT)
