# 產科學習室

三模組產科教學試用版，獨立於既有 `birth-sim-web`。提供胎位探索與自我測驗、分娩機轉七段直接操作、胎心率曲線與動態床邊情境。各模組分別保存本機進度、回饋及摘要。2026-11-02 依使用者指示撤下四段觸診與胎心監測模組，製作資料封存於本機，Git 歷史保留。

## 開發與驗證

```sh
npm ci
npm run dev
npm test
npm run build
```

本機使用 `http://127.0.0.1:5178/`。獨立入口為 `?module=fetal-position`、`?module=birth-mechanism` 與 `?module=fetal-heart-rate`；模組總覽為 `?module=all`。進度只存在當前瀏覽器、當前網站來源的 localStorage，不收集真實姓名或學號。

## 模型來源與選用理由

依使用者要求先搜尋 GitHub 現有醫學教育模型，再決定可直接改編或以 Blender 製作。

| 候選 | 調查結果 | 決定 |
| --- | --- | --- |
| [MSF3Dprinting/pelvis-model](https://github.com/MSF3Dprinting/pelvis-model) | MIT 授權；實際下載 STL 並製作三視圖。主要用於 MVA 訓練，外觀與骨盆完整度不適合本次視角，使用者亦提出外觀問題。固定來源版本見 provenance。 | 淘汰，未放入執行畫面 |
| [HiMahendraBeniwal/female-atlas](https://github.com/HiMahendraBeniwal/female-atlas) | 提供 Human Reference Atlas 女性解剖模型的來源線索。應用程式與資料授權分開判讀；直接核對原始 DOI。 | 選用原始 HRA 資料中的骨盆 |
| [Alaa-Essam5/Anatomy_3D_puzzel](https://github.com/Alaa-Essam5/Anatomy_3D_puzzel) | 程式碼有 MIT，但所檢視版本未提供本次可用的完整骨盆資產。 | 不採用 |
| [Junaid2299/FetusViewer](https://github.com/Junaid2299/FetusViewer) | 有早期胎兒 GLB，未查得清楚的模型再利用授權，亦不符合本次頭位教學姿態。 | 不採用 |
| [HarshaShivaKumar7/3D-Fetus](https://github.com/HarshaShivaKumar7/3D-Fetus) 與 [ZelimDamian/ChildBirth](https://github.com/ZelimDamian/ChildBirth) | 未查得可支持本次模型改編與公開發布的明確授權。 | 不採用 |
| [FNNDSC/pl-surfaces-fetus](https://github.com/FNNDSC/pl-surfaces-fetus) | 胎兒腦部表面處理工具，並非所需全身胎兒模型。 | 不採用 |

骨盆採 [Human Reference Atlas United Female v1.5](https://doi.org/10.48539/HBM352.BTSQ.586)，Kristen Browne、Heidi Schlehlein，2023，CC BY 4.0。資料取自 NLM Visible Human Female。擷取左右髂骨、坐骨與恥骨，加上薦骨、尾骨，共八個外層骨組件；只做等比例縮放、定位、表面法線和材質處理。授權依 DOI 的 DataCite 原始中繼資料確認，非僅沿用第三方專案聲明。詳細來源、SHA-256 與組件名保存在 `docs/pelvis-provenance.json`；授權保存在 `licenses/HRA-CC-BY-4.0.txt`。

胎兒以 Blender 4.5.3 LTS 自製為可編輯教學示意。臉部依回饋改成連續曲面，調整頭位下的五官位置、鼻翼、下頜與閉眼線條。用途為枕位方向辨識，未建立生理尺寸、組織形變或產道碰撞模型。

## 編輯與重建模型

`assets-source/female-pelvis.blend` 為擷取後骨盆；`assets-source/fetal-position-assembly.blend` 保存骨盆、胎兒、五官和檢視相機。GLB 位於 `public/models/`，可由 Blender 開啟來源後另存匯出。原始全身 GLB 約 201 MB，不隨網站載入。

完整重建依序執行：

```sh
blender --background --python scripts/extract_pelvis.py -- /absolute/path/3d-vh-f-united.glb /absolute/path/hra-pelvis-extracted.blend
blender --background --python scripts/build_models.py -- /absolute/path/hra-pelvis-extracted.blend /absolute/path/obstetric-learning
blender --background --python scripts/inspect_face.py -- /absolute/path/obstetric-learning
```

座標以母體為基準：網頁 +X 為左、+Y 為頭側、+Z 為前。Blender 對應 `(X, -Z, Y)`。胎兒未旋轉時枕部朝 +Z，LOA／LOT／LOP 分別旋轉 +45／+90／+135 度，ROA／ROT／ROP 分別為 -45／-90／-135 度。攝影機旋轉不改變答案。這組方向契約有自動測試。

## 階段回看

2026-10-15 完成第一個可操作切片。使用者已接受更新後骨盆與整體造型，臉部依後續意見修整。整體教學內容仍由使用者本人定稿；這筆視覺回饋不視為所有醫學內容已核准。

已檢查：三步教學、六個胎位、OA／OP 補充、無效代號、錯誤解說、正確答案、重試、六題摘要、重整續作、清除取消與確認、摘要下載、模型視角／縮放／標註；桌面和 390px 手機視窗。自動測試涵蓋母體方向、六題不重複、輸入正規化、回饋、重複提交、重試與毀損資料復原。

待階段驗收：使用者逐一核對六胎位與教學文字；iPhone Safari、Android Chrome、iPad Safari 真實裝置手勢與效能；教師實際試教。電腦視窗測試不替代實機驗收。

本次發行僅包含胎位、分娩機轉與胎心率，共用網站入口與互動元件，不與現有產房模擬聯動。

## 分娩機轉（M3）

重新調查 GitHub 分娩模擬專案，檢視指定 commit 與資產授權，未找到可直接用於本次七段教學的完整資產。候選、版本、採用理由及教學文獻保存於 `docs/birth-resource-audit.json`。骨盆沿用已接受的 HRA 女性骨盆，胎兒骨架與動畫以 Blender 自製。

`src/birth-poses.json` 是版本化動作來源；Blender 烘焙為 42 秒的 `Birth_Sequence`，連續示範與分段操作共用它。`assets-source/birth-mechanism-rig.blend` 保留可編輯骨架，`public/models/birth-fetus.glb` 為分娩專用資產，不覆寫胎位模組。

```sh
blender --background --python scripts/build_birth_rig.py -- /absolute/path/obstetric-learning
blender --background --python scripts/inspect_birth.py -- /absolute/path/obstetric-learning /absolute/path/review-output --all-frames --no-render --strict
```

頭頸採漸變權重，頭與手分開綁定。動畫只供單一 LOA 教學示意，不提供真實尺寸、產程預測、接生拉力、軟組織或接觸力學模擬。幾何檢查只能排查既定動畫的穿模，不能視為臨床驗證。模型比率與位移均為正規化示意值。

操作紀錄使用獨立 `obstetric-learning.birth.v1`，保存各段完成、首次結果、重試、提示及排序紀錄，可下載 JSON 摘要。觀看動畫不計入操作完成；清除本模組不影響胎位紀錄。本階段當時延後 QR code；統一發行的正式入口與圖片見下方。

完整製作規格以 `scripts/build_spec.py` 產生於工作區 `output/`，保留原四模組全階段，新增 M3 的資源、Blender、逐段互動、保存及驗收細項。

歷史版本（2026-10-15，birth-motion-2）依第七段穿骨回報修正分娩專用比例與路徑。先沿通道下降，身體通過後再向前移；一併修正內轉與外轉過渡。當時全程 0–1260 影格的頭、頸及軀幹表面與八個骨盆組件相交數皆為零。目前版本的檢查方法、範圍及輸入 SHA-256 保存在 `docs/birth-geometry-review.json`；並非接觸力學或臨床驗證。

分娩模組已檢查七段操作、兩段控制先後、錯答重試、排序錯誤與正確、首次結果、下載、續作、減少動態及清除隔離；桌面與 390×844 手機視窗。連同胎位模組 16 項自動測試通過，真實行動裝置與醫學內容仍按規格逐段驗收。

## 模型直接操作（v0.6）

分段練習的動作滑桿已移除。下降、固定及娩出直接抓取胎兒網格或青綠操作點拖動；屈曲、內轉、伸展及復位／外轉則直接轉動。手勢沿已檢查的 Blender 姿態路徑進行，未改模型或動畫幾何。屈曲與伸展預設側面剖視以露出頭頸；可切回完整骨盆。

「操作模型」與「轉動視角」分開。第六、七段的第一部分到位並放開後，才切換第二部分；回退第一部分會清除第二部分進度。送出後鎖住模型，重試另記一筆。進度沿用原儲存鍵與格式，舊紀錄繼續有效。

Pointer Events 支援滑鼠及觸控，抓取採指標捕捉，取消、失焦、背景或切換模式均釋放。模型操作點可 Tab 聚焦，方向鍵微調，Home／End 到起迄點；仍須確認動作。實際測試涵蓋網格抓取、箭頭拖動、弧線轉動、錯方向、兩部分解鎖／回退、視角不改答案及手機視窗；真實觸控裝置仍需實機回看。


## 分娩機轉比例與路徑修正 M1 v1.5

2026-12-01 依兩支參考影片及現況比對，重建分娩專用骨架與路徑。胎兒縮放由 0.65 調整為 0.95；分娩另載入 `birth-pelvis.glb`，對 HRA 原來源作姿態及下段出口的教學形態校準。它是標示改編的教學變體，胎位辨識仍沿用原 `pelvis.glb`。縮放與座標是正規化參數，沒有病人尺寸或臨床骨盆測量用途。

改以胎頭中心作路徑錨點，連續呈現入盆、屈曲、枕部內轉、著冠及繞過恥骨聯合下緣的伸展。新增軀幹骨架，讓肩部轉向後軀幹接續跟進，並收攏四肢。入口參考線、雙頂徑線與恥骨聯合下緣標誌共用校正座標。復位、肩部內轉帶動外轉、前肩及後肩軀幹操作仍分開進行。

`birth-motion-3` 為共用動作參數及 GLB 快取版本，`birth-2` 為學習紀錄版本。舊版動作與排序結果保留在 `previousAttempts`、`previousOrderHistory`，可隨摘要下載；新版完成進度重新開始。七段直接操作、錯方向回饋、提交鎖定、排序及重新整理沿用。

製作來源與逐段要求見 [影片比對](docs/birth-video-review-2026-12-01.md)、[來源清冊](docs/birth-resource-audit.json)、[幾何檢查](docs/birth-geometry-review.json) 及 [發行規格 v1.5](specifications/產科三模組正式發行_變更與驗收規格_v1.5.docx)。頭頸、四肢、軀幹及全段畫格須同時檢查，單純無穿骨不代表臨床生物力學驗證。

## 胎心率床邊探頭與台詞 v1.6

2026-12-06 依提供畫面修正探頭：藍色 FHR 改至側下腹的胎背／胎心音最清楚處示意，白色 TOCO 由胸前移到孕腹隆起處的側上腹宮底示意位置。Blender 同步重製固定帶與導線起點，模型快取版改為 `fhr-room.glb?v=5`。接觸任務沿病服曲面與法線移動，拖回定位圈或 Home、Enter 均可恢復訊號；放置依據見 [OpenStax 16.2](https://openstax.org/books/maternal-newborn-nursing/pages/16-2-external-and-internal-monitoring)。示意模型不替代實際胎位與胎心音定位。

A、B、C 的 `patient` 分別使用教師指定的新台詞；字幕、語音呼叫與新詢問紀錄共用 `sceneSample` 的文字。保留既有回應快照和學習進度，沒有調整波形、題目答案或儲存版本。完整配置、台詞、製作步驟與驗收要求見 [發行規格 v1.6](specifications/產科三模組正式發行_變更與驗收規格_v1.6.docx)，來源與模型雜湊見 `docs/fhr-room-provenance.json`。

## 胎心率（M2，v0.7）

已依規格第十、十一章製作三類各三段的合成波形。先查 GitHub CTGViewer、Oxford 繪圖套件、ctgen 及 PhysioNet；本階段未採用外部程式或臨床個案，資源與授權決定見 `docs/fhr-resources.md`。依規格第十五章，M2 採可縮放 2D 圖形，不新增 Blender 模型。

示範可比較三類與每類三個範例。雙軌共用秒數座標、播放游標、5／10／20 倍縮時回放、局部放大與前後平移。標記練習直接點或拖動兩條曲線，另提供秒數輸入、前後一秒、移除及游標替代。送出後分別回饋高峰、最低點、類型與整段起訖，空白不記次數。

`src/fhr.ts` 的事件與答案共用資料，九段都可重現；包含平台答案區間與谷底正好對齊宮縮的變異性減速。參考位置前後 5 秒為待試教校準容差。六題自主判讀按三組來源各取兩題，題序保存；目前 trace-07 至 trace-09 的整段答案均為變異性減速；`obstetric-learning.fhr.v1` 獨立保存草稿、首次結果、重試與提示，可下載 JSON 或確認後僅清除本模組。

已檢查桌面與手機尺寸 IAB 的實際拖動、放大、平台邊界、分項錯誤回饋、正確與重試、重新整理、六題完成、摘要與下載。24 項自動測試涵蓋三個已實作模組；完整規格 v0.7 共 42 頁，第三十六至四十二章列製作細節。真正觸控裝置與九段題庫醫學核准仍按規格回看。本階段當時延後 QR code；統一發行見下方。

## 胎心率動態產房 M2 v0.8

預設胎心率入口為動態 3D 產房，曲線練習頁籤保留 v0.7 的九段波形與紀錄。可詢問產婦、核對脈搏、成對記錄宮縮、拖回探頭接觸點，再判讀與按事件回看。人物、床旁螢幕、側欄監測共用病例時間，無訊號區間不回填，也不改變原始減速。預設三倍，可暫停選一倍或六倍；音效預設關，所有語句有文字。

先查 GitHub，採 MakeHuman 官方 CC0 核心資產，在 Blender 4.5.3 LTS 製作成人半臥姿態、孕腹、病服、形變及原創房間。來源與逐檔雜湊見 docs/fhr-room-provenance.json，授權見 licenses/MakeHuman-core-CC0.md；assets-source/fhr-room.blend 可編輯，scripts/build_fhr_room.py 可重建。GLB 約 3.17 MB。沒有採用 AGPL 模型或執行第三方外掛。

床邊情境使用獨立 obstetric-learning.fhr-room.v1 儲存，不覆寫原曲線、胎位或分娩機轉資料。完整規格 v0.8 五十章五十頁，第四十三至五十章詳列新流程、模型、同步、互動、保存與驗收。醫學數字、語句、容差與真實觸控仍待使用者試教驗收。本階段當時延後 QR code；統一發行見下方。

## 變異性減速修正 M2 v1.4

2026-11-30 依使用者更正與兩張參考圖，trace-07 至 trace-09 改為每次突降後恢復至原設定基線的變異性減速，包含 V 型、短 U 型及 W 型。v1.3 的持續低心率尾段由本版取代；歷版規格與分數保留供回看。三個案例各有三次事件，深度、寬度與相對宮縮時序變化，尾端恢復基線附近。

[直接進入變異性減速 C](https://changyi123456.github.io/obstetric-learning/?module=fetal-heart-rate&case=room-c)。情境 C 與影片共用 trace-08，依序為 V、W、短 U 型。中間 W 型較深谷底為 3:00，標記與宮縮高峰對齊；不能只用兩點先後判讀。側欄、床旁螢幕、曲線與心音共用取樣。整段答案改回變異性減速；不顯示上一版持續低值提醒。

版本為 `fhr-3`、`fhr-room-3`；新變異性波形版本 `variable-recovery-1`，儲存鍵不變。接受前兩版紀錄，受影響草稿及舊版進行中測驗重開；歷次分數不改算，保留下載並排除新版完成。早期、晚期與其他模組紀錄保留。

影片交付為完整七分鐘資料壓縮成一分鐘的 1080p MP4，含依顯示心率合成的心音。聲音本身不加速七倍。影片從同一監視器元件與資料函式錄製；畫面標明教學合成與縮時，母體脈搏未量測保持空值。詳細時間與驗收流程見 v1.4 規格。

依據：[AHRQ 胎心監測名詞](https://www.ahrq.gov/patient-safety/settings/labor-delivery/perinatal-care/modules/strategies/safe-electronic-tool.html)、[NICE NG229 減速評估](https://www.nice.org.uk/guidance/ng229/chapter/Recommendations)。圖形是合成教學設定，形狀需搭配急降速度、持續時間與恢復判讀；七分鐘不宣稱可建立完整十分鐘臨床基線。

## 三模組新版 QR 發行 2026 年 12 月 10 日

新版總覽：[產科學習室](https://changyi123456.github.io/obstetric-learning/?module=all&entry=20261210)。

| 教學模組 | 練習入口 | 中文標示 QR 圖片 |
| --- | --- | --- |
| 胎位辨識 | [進入練習](https://changyi123456.github.io/obstetric-learning/?module=fetal-position&entry=20261210) | [PNG](public/qr/01_胎位辨識_20261210.png) |
| 分娩機轉 | [進入練習](https://changyi123456.github.io/obstetric-learning/?module=birth-mechanism&entry=20261210) | [PNG](public/qr/02_分娩機轉_20261210.png) |
| 胎心率情境觀察 | [進入練習](https://changyi123456.github.io/obstetric-learning/?module=fetal-heart-rate&entry=20261210) | [PNG](public/qr/03_胎心率情境觀察_20261210.png) |

本次僅更新 GitHub Pages。原 Sites 網站維持先前版本。兩個網域的本機進度各自保存，不會自動轉移。三張 QR 已於 2026-12-10 全部換發，使用 `entry=20261210`。缺少或不符合目前版本的舊網址只顯示停用通知，沒有直達新練習的導覽、按鈕或自動跳轉。一般內容更新可維持本次新網址；再次換發時需同步調整共用入口版本。

推送 `main` 後，GitHub Actions 使用 Node 22、`npm ci`、`npm test` 及 `npm run build -- --base=/obstetric-learning/`，再發布 `dist`。一般根目錄發布使用 `npm run build`。模型路徑由 `src/assets.ts` 跟隨 Vite base，避免子目錄 404。

[目前發行變更規格 v1.7](specifications/產科三模組正式發行_變更與驗收規格_v1.7.docx) 說明移除範圍、三個入口、舊連結處理、資料保存與 QR 交付流程。[歷版完整製作規格 v1.1](specifications/產科四模組模擬教學_完整製作與階段驗收規格_v1.1.docx) 保留全部70章作為歷史階段記錄；其中四段觸診不再適用於目前公開版本。[先前四模組檢查紀錄](docs/final-validation.md)。

重新產生 QR：安裝 Python Pillow 與 ReportLab，執行 `python scripts/build_qr_codes.py --font /path/to/NotoSansCJKtc-Bold.otf`。可指定 `--base-url` 與 `--output-dir`；公開模組與 QR 名稱共用 `src/modules.json`、入口版本共用 `src/entry.json`，完整網址保存在 `public/qr/links.json`。輸出黑白 PNG、M 錯誤更正、四個 QR 小方格寬的安全區及下方中文名稱。交付前需解碼及以實際手機試掃。

發布設定參考 [Vite 靜態部署](https://vite.dev/guide/static-deploy.html) 與 [GitHub Pages 自訂工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

目前導覽與發行包只含三個模組。所有缺少新入口版本的舊網址顯示停用頁；包含新入口版本但指定觸診或未知模組時才回到新總覽。不載入觸診頁面；學習資料鍵與歷史紀錄保留。公開資產不再包含 palpation-room.glb 或第四張 QR。

入口核對由 `src/entry.ts` 在掛載教學元件前執行。停用頁不讀寫學習進度、不載入 3D 模型；開過新 QR 不會使舊 QR 恢復。導覽、品牌與總覽列均產生含新入口版本的連結。舊公開 QR PNG 已撤下，本機歷版套件保留，僅發放 `_20261210` 新版。
