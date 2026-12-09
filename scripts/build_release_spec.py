"""Build the current release amendment while preserving the full historical specification."""
from pathlib import Path
import json
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

PROJECT = Path(__file__).resolve().parents[1]
OUT = PROJECT / 'specifications' / '產科三模組正式發行_變更與驗收規格_v1.7.docx'
MODULES = json.loads((PROJECT / 'src/modules.json').read_text())
ENTRY = json.loads((PROJECT / 'src/entry.json').read_text())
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
p('版本變更與階段驗收  v1.7  更新日期 2026 年 12 月 10 日', 'Subtitle')
p('本次公開網站保留胎位辨識、分娩機轉與胎心率情境觀察，四段觸診維持撤下。依 2026 年 12 月 10 日指示換發三張 QR code 及練習入口，舊入口顯示停用通知。此規格補充既有七十章製作規格，公開範圍以本版為準；第三與第四頁保留胎心率波形修正規格，第五與第六頁保留分娩模型與操作，第七頁保留探頭及台詞規格，第八頁說明本次 QR 換發與舊入口停用流程。')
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
    cells[1].text = '?module=' + module['id'] + '&entry=' + ENTRY['revision']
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
p('新版總覽 https://changyi123456.github.io/obstetric-learning/?module=all&entry=20261210').paragraph_format.space_before = Pt(8)
p('總覽及三個入口均須包含 entry=20261210。模組與 QR 名稱共用 src/modules.json；入口版本共用 src/entry.json。')
h('移除範圍與相容處理')
p('首頁與頂端導覽只顯示三個主題。移除觸診頁面、專用互動程式、樣式、Blender 重建腳本、觸診模型及第四張公開 QR，不讓撤下內容繼續出現在發行包。胎心率情境仍使用自己的產房模型與人物來源。')
p('缺少或不符合目前入口版本的舊網址一律顯示停用頁，不直接載入練習。通過入口版本後，未知模組或舊觸診模組值才轉為總覽；三個教學資料鍵與本機學習紀錄保留。')
h('製作資料保存')
p('觸診專用資料封存在本機新版資料夾內的「封存_四段觸診_2026-11-02」，保留原路徑結構與 SHA-256 校驗。Git 既有歷史與完整規格 v1.1 保留；封存內容不隨本次網站發行。')

doc.add_page_break()
h('階段製作與驗收流程')
for text in [
    '第一階段 核對撤下範圍。先封存觸診專用原始碼、模型、來源清冊與舊 QR；逐檔比對校驗，再從公開來源移除。保留三個現有模組的模型與學習內容。',
    '第二階段 修改入口。首頁、頂端導覽及說明維持三模組；所有新網址附入口版本，舊網址改顯示停用頁。檢查深層連結、重新整理、首頁切換與學習進度，避免連到已移除頁面。',
    '第三階段 本機驗證。執行現有相關單元測試、TypeScript 與 GitHub Pages 子目錄建置。檢查產物不含觸診程式、模型或第四張 QR；瀏覽器確認三個模型載入，主要按鈕可操作，主控台沒有相關錯誤。',
    '第四階段 上架 GitHub。推送既有 main，由既有 GitHub Actions 執行測試、建置及 Pages 部署。使用 /obstetric-learning/ 作為 base；確認部署成功後，逐一開啟正式三入口及舊觸診網址。',
    '第五階段 QR 交付。依目前三入口產生 PNG 與網址清單，逐張用獨立解碼器比對完整 HTTPS 網址，檢視中文名稱與留白，再交付三張原圖、總覽及 ZIP。本次全部換發，舊版圖片指向的舊網址停用。',
]:
    p(text)
h('QR 圖片規格')
p('每個教學主題一張白底黑碼 PNG，下方標示「胎位辨識」「分娩機轉」「胎心率情境觀察」。採 M 錯誤更正、至少四個 QR 小方格寬的安全區、整數像素方格與 300 DPI 中繼資料；本次原圖為 1256 × 1384 像素，下方另標示 2026-12-10 新版。名稱需完整置中，不能裁掉字或把裝飾壓到方格。')
p('public/qr/links.json 僅保留三筆網址，圖片只含這三個入口。舊四張套件保留作歷史資料；本次交付檔案明確標示三模組，避免誤發已撤下的第四張圖。')
h('回歸範圍與後續維護')
p('胎位辨識需能切換教學與探索；分娩機轉需能操作播放與暫停；胎心率需能進入動態床邊情境及曲線練習。桌面與窄版檢查入口數量、可讀性、橫向溢出及模型載入；瀏覽器模擬不取代手機或平板實機試教。')
p('本次僅更新 GitHub Pages；原 Sites 網址保留先前版本，未與本次 GitHub 發行同步。若未來再換入口版本、帳號或儲存庫，須同步產生及解碼核對 QR。重新啟用觸診時，應先從本機封存或 Git 歷史取回，再做獨立內容與操作驗收。')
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
p('床邊名稱改為變異性減速 C，案例參數仍為 case=room-c，但須使用包含目前 entry 版本的胎心率新入口。至少兩個完整事件後才符合充分觀察回饋；不再要求等待後段低心率兩分鐘。詢問、母體脈搏、宮縮成對記錄與訊號核對規則沿用。側欄、3D 螢幕、曲線與聲音使用同一資料函式。回看只到實際觀察終點。')
h('歷版紀錄相容')
p('儲存鍵沿用，內容版本升為 fhr-3 與 fhr-room-3，變異性波形版本為 variable-recovery-1。接受前兩版資料；受影響草稿與進行中的舊版測驗重新開始。保留 transient-1 與 persistent-low-1 的歷次答案和既有分數供下載，不重新改算、不列為新版完成。早期、晚期與其他模組的有效紀錄保留。')
h('一分鐘影片規格與製作流程')
p('第一步完成數據、判讀與狀態轉換測試，再以實際網頁檢查桌面及窄版。第二步使用同一 FhrSceneMonitor 與 trace-08 錄製專用監視器視窗，內容依序呈現 V 型、W 型與短 U 型，時間由 0:00 至 7:00。第三步將完整資料以約 7 倍加速壓縮到 59 秒，保留最後約 1 秒尾畫面，成片 60 秒。')
p('輸出為 MP4、1920 × 1080、30 fps、H.264 yuv420p 與 AAC 音軌。合成雙聲心音依顯示心率調整節奏，不把心音本身加速七倍；母體脈搏未量測顯示空值。畫面明示合成教學數據及縮時，沒有臨床個案錄影。新檔以變異性減速修正版命名，保留上一版影片作為歷史檔案。')
h('階段驗收與發布')
p('數據關逐小數秒核對範圍、三種形狀、急降時間、雙谷較深標記、各事件恢復與 7:00 末值。互動關確認錯誤與正確答案、重試、六題完成、舊版轉換、重新整理及回看。畫面關檢查桌面與 390 像素窄版、模型載入、控制台及橫向溢出。')
p('交付關執行測試與 GitHub Pages 子目錄建置，正常推送 main 後確認部署與正式網址；本次換發的三個入口與 QR 依第八頁規格。影片關檢查開頭、V 型、W 型、短 U 型與末格，核對片長、解析度及音軌，再完整解碼確認檔案可讀。原 Sites 網址未同步，正式發行以 GitHub Pages 為準。')
doc.add_page_break()
h('分娩機轉模型校正規格')
p('本次依 2026 年 12 月 1 日指示，修正胎頭相對骨盆過小及分段動作不準確的問題。以單一 LOA 頭位示範，保留七段導覽、直接拖動轉動、排序、摘要與個別模組儲存。胎位辨識使用的原骨盆及胎兒、胎心率情境與舊版產房維持原資料。')
h('影片與解剖依據')
p('先檢視 Ellen Doula Care 的實體模型示範與逐字稿，重點為 2:25–3:28 屈曲內轉、4:48–6:13 著冠、6:13–6:42 伸展、6:52–7:37 復位外轉與娩出；再逐段檢視 Nucleus Medical Media 的側面及出口小視窗。影片僅作動作參考，未複製模型、影格或音訊至網站。')
p('影片 https://www.youtube.com/watch?v=BWiKTiLT7BM')
p('影片 https://www.youtube.com/watch?v=Ys57bHKdgs4')
p('解剖核對 GLOWM Management of Second Stage of Labor 與 AAFP 固定定義。固定以雙頂徑通過入口平面顯示，station 0 另以坐骨棘參照。人體尺寸與分娩路徑有差異，本版是教學模型，不宣稱可作個人骨盆測量或分娩方式判定。')
h('比例與骨盆變體')
p('原始 HRA 女性八個骨組件及 CC BY 4.0 來源保留。分娩另輸出 birth-pelvis.glb：調整整體姿態並局部校準下段出口形狀，保留恥骨聯合中線與上段外形；它是教學變體，不再表示完全未改形的 HRA 掃描。胎位辨識仍載入原 pelvis.glb。')
p('胎兒正規化縮放由 0.65 調整至 0.95，約增加 46%。入口平面與胎頭雙頂徑使用同一座標；顯示雙頂徑線、恥骨聯合下緣標誌，以及可開關的半透明產道輪廓與斜向出口參考環。四肢收攏、下軀幹外形配合蜷曲姿態校正，新增可彎曲、可延後轉向的軀幹骨架。縮放、角度與距離皆是模型參數，畫面不標示臨床公分。產道輪廓用於說明通過位置，不計算軟組織受力或撕裂。')
h('Blender 製作與輸出')
p('第一階段量測原骨盆及未變形胎兒，核對入口、出口與頭頸座標。第二階段建立分娩專用骨盆、頭部中心錨點、頭頸及軀幹骨架，保留原臉部造型。第三階段先核對關鍵姿勢，再校正連續路徑、肢體與骨盆距離。第四階段以 30 fps 烘焙 42 秒，所有活動骨架都需有動畫軌。')
p('可編輯來源 assets-source/birth-mechanism-rig.blend；重建腳本 scripts/build_birth_rig.py；共用動作參數 src/birth-poses.json。網站載入分娩專用骨盆與胎兒 GLB，模型快取使用動作版本。來源、修改、授權與最終雜湊存入 docs，讓後續可重建核對。')
doc.add_page_break()
h('分娩七段製作與驗收要求')
for text in [
 '下降與固定 胎頭沿骨盆軸下降，與屈曲、轉向重疊。入盆完成時，雙頂徑兩端均跨過同一入口平面；入口線不能只依畫面美觀任意擺放。',
 '屈曲 下巴向胸部靠近，頭與頸保持連續。使用下巴至胸部距離及側面觀察核對，整體身體傾斜不能冒充頭頸屈曲。',
 '內轉 本例枕部由左前方轉至母體前方；胎頭繼續下降，頭與肩保持合理相對方向。觀察側面與出口視角，不讓相機轉動改變練習答案。',
 '伸展 先呈著冠，再沿恥骨聯合下緣的弧形關係逐漸伸展，額、臉、下巴接續娩出。頭部中心、頭頸姿態與軀幹彎曲共同調整；避免胎頭先落到很遠處才原地仰頭。',
 '復位與外轉 分成兩次操作。第一部分解除頭肩相對扭轉，第二部分由肩部內轉帶動外露胎頭外轉；軀幹延後跟進，不能整個胎兒同時空轉。',
 '肩與軀幹娩出 分成前肩及後肩軀幹兩部分。前肩通過恥骨弓下後，才接續呈現後肩與軀幹通過。頭頸連續，肩部轉向、軀幹彎曲與沿路徑下降須同步。',
]:p(text)
h('操作與歷版進度')
p('延用直接抓住胎兒或青綠標記拖動轉動，保留鍵盤替代、重設、錯方向回饋、提交後鎖定與分段重試。兩部分操作需依順序進行；第一部分未到位不能跳到第二部分，退回第一部分須清除第二部分進度。連續播放與拖時間軸不算操作完成。')
p('內容版本更新為 birth-2，動作版本 birth-motion-3，沿用原儲存鍵。舊版已完成結果轉存為歷版動作與排序紀錄，保留原始分數供摘要下載；新版完成狀態重新開始，重新載入不重複轉換。不更動胎位與胎心率紀錄。')
h('整體驗收與發布')
p('先驗證入口平面、雙頂徑通過、屈曲、內轉、伸展往前繞行、頭肩先後與前後肩順序，再檢查連續性與骨性表面穿越。完整網格檢查需涵蓋頭、頸及含四肢的軀幹，並檢查整段烘焙畫格；無穿骨結果不等於臨床生物力學已驗證。')
p('瀏覽器核對桌面及窄版、模型載入、七段直接操作、兩段操作先後、重試、排序、摘要、重新整理、播放暫停、剖視與視角切換。執行測試及 GitHub Pages 子目錄建置後，正常推送 main，確認正式部署。本次入口與 QR 換發依第八頁規格。')
doc.add_page_break()
h('胎心率床邊探頭與台詞修正 v1.6')
p('依 2026 年 12 月 6 日提供的床邊畫面及監測配置參考，調整兩個探頭在孕腹的實際模型位置，並將 A、B、C 三個情境的孕婦回應改為指定台詞。更新適用於床邊情境，保留既有合成曲線、判讀答案與學習紀錄。')
h('探頭位置與模型要求')
p('藍色胎心率超音波探頭放至側下腹，以本例頭位胎兒的胎背／胎心音最清楚處作示意；白色 TOCO 由過高的胸前位置往孕腹移回，置於孕腹隆起處的側上腹宮底示意位置。實際左右側須依胎位、胎背與訊號判斷，不把單一固定側當作所有產婦的答案。配置依據：OpenStax Maternal Newborn Nursing 16.2 External and Internal Monitoring，圖 16.19。')
p('教材網址 https://openstax.org/books/maternal-newborn-nursing/pages/16-2-external-and-internal-monitoring 。參考圖片僅作位置比對，未複製插畫至網站。')
p('使用 Blender 4.5 重建：胎心探頭表面投射起點為模型 X=0.115、Z=0.13；TOCO 為 X=0.11、Z=0.035，沿病服表面法線抬高 0.023。座標是既有場景公尺單位，不是病人放置距離指示。兩條固定帶沿孕腹表面重新產生，導線起點跟隨新探頭位置；保留各探頭及其面盤為獨立節點。')
p('接觸調整時以射線求腹部表面與法線，使探頭沿曲面移動及轉向；超出腹部邊緣時限制可見位移。定位圈使用新基準位置。Home 對齊與 Enter 確認、直接拖曳、訊號空缺與恢復均保留，修正接觸不改寫或回填原始波形。')
h('三個情境的指定台詞')
for text in [
 '床邊監測 A：孕婦「護理師，我感覺宮縮越來越頻繁，宮縮也更痛了」。',
 '床邊監測 B：孕婦「護理師，請問寶寶的心跳下降，會不會有危險?」',
 '床邊監測 C：孕婦「護理師，機器出現警示聲，是不是寶寶有危險?」',
]:p(text)
p('情境回應依 A、B、C 個別設定，字幕、啟用音效後的中文語音及新詢問紀錄使用同一文字來源；不再被宮縮時段的通用短句覆蓋。人物說話時間依句長調整。保留原先已儲存的回應快照，不批次重寫歷史紀錄，也不重設既有進度或變更儲存版本。')
h('檢查與發布次序')
p('先核對 Blender／GLB 內探頭位置、子節點、固定帶、導線及人物形變，再檢查桌面與窄版三個情境的詢問、字幕、語音呼叫、觀察紀錄與重新整理。另走查 A 的探頭遺失、拖曳及鍵盤恢復、訊號空缺保留與監視器視角，執行既有測試及正式子目錄建置。通過後發布 GitHub Pages 並核對正式模型雜湊；本次入口與 QR code 換發依第八頁規格。')
doc.add_page_break()
h('三個 QR code 換發與舊入口停用 v1.7')
p('換發日期：2026 年 12 月 10 日。三個練習均改用 entry=20261210 的新網址，依新網址重新編碼三張 QR PNG；只更換圖樣而仍使用舊網址不算換發完成。教師須以本次三張新版圖片替換已發放的舊圖。')
h('新版網址與交付圖片')
for module in MODULES:
 p(module['qrName']+'：https://changyi123456.github.io/obstetric-learning/?module='+module['id']+'&entry='+ENTRY['revision'])
p('檔名加入 _20261210；中文名稱下方另印 2026-12-10 新版。採白底黑碼、M 錯誤更正、四格安靜區與整數像素方格，三張使用相同版本及尺寸 1256 × 1384 像素，300 DPI。交付三張原圖、網址清單及 ZIP，總覽供教師核對。')
h('舊 QR 的實際停用行為')
p('舊印刷品與圖片仍能被相機解碼，但其網址開啟後只顯示「此連結已停用，請使用教師重新提供的新版 QR code」。停用頁不含自動跳轉、教學導覽或直達新練習的按鈕。舊的三個 module 網址、release 版本連結、曲線深層連結及不帶新 entry 的根網址均適用；不相符、空白或重複的 entry 也不開啟練習。')
p('入口狀態僅依每次網址判斷，不在 localStorage 保存通行狀態；掃過新 QR 後再掃舊 QR，仍須顯示停用頁。停用頁不掛載教學元件，不載入 3D 模型、不讀寫學習進度。新 QR 沿用原資料鍵與歷史紀錄。已開啟的舊頁須重新整理或重新掃碼後才會載入新停用畫面。')
h('製作、檢查與發布次序')
for text in [
 '一、先核對公開三入口與舊 QR 解碼內容，保留原教學模型、波形與個別學習資料。',
 '二、設定共用入口版本，加入停用頁，將品牌、總覽、模組列及切換導覽全部改為新版網址。',
 '三、以同一份入口版本與模組清單生成三張 QR；獨立解碼每張圖片並逐字核對網址、中文名稱、日期與安全區。撤下舊公開 PNG，本機歷版套件保留作歷史資料。',
 '四、測試舊入口停用且無模型載入或紀錄改寫，新三入口可載入、操作、切換與重新整理；桌面及窄版均檢查。執行測試及 GitHub Pages 子目錄建置。',
 '五、推送 main 並確認 Pages 部署成功，再以正式站驗證新舊入口及新 PNG 雜湊；最後複製新版交付資料夾、網址清單、總覽及 ZIP。',
]:p(text)
OUT.parent.mkdir(parents=True, exist_ok=True)
for root in (doc.styles.element, doc.element):
    for border in list(root.iter(qn('w:pBdr'))):
        border.getparent().remove(border)
doc.save(OUT)
print(OUT)
