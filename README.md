# 《誰在葉子上開窗？》互動立體故事書

- **GitHub Pages 網站：[https://angusqaq.github.io/leafwindow-storybook/](https://angusqaq.github.io/leafwindow-storybook/)**
- **Surge 網站：[https://leafwindow-storybook.surge.sh/](https://leafwindow-storybook.surge.sh/)**

兩條都是固定網站連結，每次更新會一併同步。原始碼與提交紀錄見 [GitHub 專案](https://github.com/angusQAQ/leafwindow-storybook)。

這是以繁體中文與粵語配音製作的互動立體故事書，包含十個故事跨頁、種植遊戲與草字頭教學。目前仍在開發及驗收階段，已知限制與校音待辦見文末。

## 閱讀與操作

1. 等候載入完成，輕點封面開書；開場蜜蜂可介紹閱讀方法。
2. 使用「上一頁／下一頁」，或輕點書頁左右側翻頁。文字卡每次顯示一句，可用卡上的箭頭逐句閱讀，亦可重播句子動作。
3. 點選文字可聽讀音及查看字詞、例句。點擊人物可重播相關動作。
4. 右上角「跳頁」可直達封面、十個故事跨頁、種植遊戲或草字頭教學；「原文」提供十四個原書版面，可放大及拖動查看。
5. 選單可分別調整旁白、背景音樂及操作音效的音量，各自保存設定；背景音樂亦可獨立開關。

介面使用繁體中文黑體，教學字詞使用標楷體字族；恩恩、豆豆的人名使用專名號。手機和平板提供直向、橫向版面，實機相容性仍須驗收。

### 種植遊戲

故事最後一句播放完畢後會停留在故事頁，按「下一頁」才進入種植。

- 九面摺紙花盆預先放在書頁上，依次倒泥、播種，再完成三輪「施肥 → 澆水 → 日照」。
- 工具按住即可拖入花盆；亦保留以鍵盤選取工具、再啟動花盆按鈕的操作方式。
- 太陽位於畫面上方中央，日照步驟會顯示發光外框與「點擊太陽」提示。
- 每輪展開兩片不同字葉，三輪後六字齊全並開花。可點葉學字、再種一次，或使用「跳過種植」。
- 字葉具有至少 44 × 44 px 的獨立觸控區；拖動取消、第二根手指及動畫期間的重複操作均有保護。

### 草字頭教學與結尾

種植完成或跳過種植後，按「草字頭的故事」進入教學；亦可從跳頁選單直達。

| 段落 | 教學內容 |
| --- | --- |
| 1 | 植物形象與甲骨結構示意 |
| 2 | 小篆「艸」與楷書「艸」 |
| 3 | 「草」的形聲結構：從艸，早聲 |
| 4 | 部首「艸」與字頭「艹」的關係 |
| 5 | 花、草、葉、苗、芽、藏六個草字頭漢字 |

每段可暫停、續播、重播及前後選段；播完會停留，讓讀者手動選擇下一段。古字形是結構重繪，不冒充原始字例，頁面附中央研究院及香港中文大學的資料連結。

字卡保持直立並隨書頁翻動；最後六字採前後兩排，沒有額外柱子。最後一段播放完畢後，可點書頁或按「合上故事書」，讓書本由右向左蓋上，顯示讚揚同學認真學習的訊息。「再讀一次」可回到封面；減少動態效果設定會直接顯示合書結果。

## 本機啟動

需要 Python 3；執行測試另需 Node.js。專案沒有需要先安裝的 npm 執行依賴。

在專案資料夾執行：

```sh
npm start
```

亦可雙擊 macOS 的 `啟動故事書.command`，或直接執行：

```sh
python3 -m http.server 4173 --bind 0.0.0.0
```

電腦開啟 <http://localhost:4173/>。同一網絡的 iPhone／iPad 可使用電腦的區域網絡 IP 加上 `:4173`；裝置之間須可互通。不要直接以 `file://` 開啟 `index.html`。

## 立體場景、素材與載入

- Three.js 負責書頁、厚紙片、摺面、光源與陰影。背景、書本、角色、植物及 UI 沿用生成素材，分開組成立體場景，不以整頁平面貼圖代替。
- 人物採完整人物的連續動作圖片，每格建立完整厚紙片，固定 UV 與比例，不拆分頭部、肢體或以拉伸貼圖補間。
- 故事花盆為有內部空間的十面容器；種植遊戲使用九面花盆、紙莖及鉸鏈字葉。葉片具有厚度與真正的幾何洞口。
- 種植遊戲的拖動、泥粒、水滴及倒入效果依已確認方式使用 Canvas 2D，與 Three.js 物件配合。
- 啟動時先顯示載入頁，必要素材載入並完成封面首次繪製後才開放操作；失敗時提供重新載入提示。配音清單不阻塞啟動，後段專用素材按頁載入。

網頁使用 [assets/runtime/](assets/runtime/) 的較小 WebP 圖集，製作原檔保留在 [assets/generated/](assets/generated/)。首輪圖集由 3,517,570 bytes 減至 1,910,380 bytes，約減少 46%。植物及環境裁切畫布重用，人物紙片按需要建立並在同頁重用。

在裝有 Pillow 的製作環境，可重新產生網頁用素材：

```sh
python3 scripts/optimize-runtime.py
```

介面使用中文字體子集；新增介面字詞時須確認字體涵蓋範圍，必要時重新產生子集。紙藝與人物動畫規格見 [PAPER-SPEC.md](PAPER-SPEC.md) 及 [ANIMATION-SAFETY.md](ANIMATION-SAFETY.md)。

## 粵語配音、音效與授權

網站播放儲存於專案內的音檔，學生使用時不需連接語音合成服務，亦不包含服務金鑰。配音清單見 [audio/manifest.json](audio/manifest.json)，聲線設定見 [audio/voice-profiles.json](audio/voice-profiles.json)。

| 角色 | 合成聲線 |
| --- | --- |
| 旁白 | `zh-HK-HiuMaanNeural`，較平穩的成人聲線 |
| 恩恩 | `zh-HK-HiuGaaiNeural`，調高音高呈現女孩童聲風格 |
| 豆豆 | `zh-HK-WanLungNeural`，使用另一聲線與音高呈現男孩童聲風格 |

童聲是合成聲線的風格調整，並非真人兒童錄音。動畫按音檔實際播放比例對時；使用者仍可逐字聽核及提出校音要求。

- **翻頁音效**：使用使用者提供的 `audio/page-turn.mp3`，長度 1.2 秒、基準音量 45%。連續翻頁會從頭重播，避免疊加；切換至背景時暫停。
- **種植音效**：泥土、種子、施肥及澆水採 Pixabay 音效剪輯，動作開始時播放，跳過或離開頁面時停止。來源及時段見 [種植音效授權紀錄](licenses/pixabay-sound-effects.md)。
- **背景音樂**：使用指定的 [Gentle Baby Sleep Lullaby Dream — alex-morgan](https://pixabay.com/zh/music/lullabies-gentle-baby-sleep-lullaby-dream-530944/)。來源頁標示 Pixabay Content License、AI generated 及 Content ID；處理方式見 [背景音樂授權紀錄](licenses/pixabay-background-music.md)。

背景音樂在開始閱讀或進入遊戲／教學後才載入並循環播放，不增加首頁初始下載量；旁白播放期間降低音樂音量。背景音樂音量預設 55%，與旁白、操作音效分開控制。切至背景分頁時暫停，回到頁面後恢復。

## 測試與驗收

```sh
npm test
```

測試涵蓋種植順序、六字不重複、拖放及重複操作保護、文字分詞、音訊播放、部首教學控制、音樂與音量設定，以及啟動載入流程。

[test-report.json](test-report.json) 與既有 `preview-*.png` 是先前檢查的紀錄及執行畫面，不代替最新 GitHub Actions 結果。有限座標、固定縮放或自動測試通過，也不等於所有接縫、遮擋與動畫細節已通過人工驗收。

## 雙站自動部署

每次更新都須建立 git commit 並推送 `main`，由兩個 GitHub Actions 工作流程分別測試及發布：

| 固定網站 | 工作流程 |
| --- | --- |
| GitHub Pages | [Test and deploy storybook](.github/workflows/deploy.yml) |
| Surge | [Test and deploy Surge](.github/workflows/surge.yml) |

**確認兩個工作流程均成功後，才回報兩站已上線。** 若其中一站失敗，須明確說明，不能以另一站成功代替。網站更新後可重新整理頁面取得新版。

### Surge 授權與部署檔案

Surge 工作流程使用 GitHub 專案 **Settings → Secrets and variables → Actions** 內的 repository secret `SURGE_TOKEN`。Token 須具有發布 `leafwindow-storybook.surge.sh` 的權限；不需要另外設定 `SURGE_LOGIN`。

首次設定或 token 需要更新時，在自己的終端執行：

```sh
npx surge@0.59.0 login
npx surge@0.59.0 token
```

將 token 直接存入 GitHub secret，不要貼到對話、提交至 Git，或連同密碼、`.netrc` 一起發布。設定後可重新執行 **Test and deploy Surge**；工作流程會讀取 `deployment.json`，確認公開網站上的 commit 與本次推送相同。若網域屬於其他帳戶，須由該帳戶授權，不改用隨機網址。

建立本機部署檔案：

```sh
python3 scripts/build-site.py /tmp/leafwindow-site
```

輸出目錄須為空。部署包保留程式、WebP／SVG 圖像、字體子集、音訊及授權；製作用 PNG／JPEG／TTF 原檔留在 GitHub，不隨 Surge 部署上傳。`CNAME` 僅寫入 Surge 部署目錄，不會改動 GitHub Pages 的網址設定。

## 已知限制與校音待辦

- **豆豆的人名校音尚未完成**：指定讀音為 `dau4 dau2`，設定見 [audio/pronunciations.json](audio/pronunciations.json)，涉及四段故事旁白及一段點字朗讀。現有 Edge 服務拒絕帶 phoneme 標記的請求，這五段音檔仍待可指定粵拼的合成方式或正確錄音。
- 「畫」作動詞 `waak6`、「朵」`do2`、「艸」`cou2`、「楷」`kai2` 的相關八段音檔已重製；覆寫設定見 [audio/pronunciation-overrides.json](audio/pronunciation-overrides.json)。仍須持續人工聽核。
- 十個故事跨頁尚未完成最終逐頁動畫驗收；人物切格跳位、道具接觸、表情、構圖、搬盆鬆手及蟲嘴對齊洞口仍須細化。
- 紙材、場景密度與彩繪細節仍需對照已確認 UI 圖片，本版不能當作最終美術成品。
- 尚未完成真實 iPhone／iPad Safari 的聲音、手勢與效能驗收，標楷體亦須目標實機確認。
- 顯示重新載入提示只代表有錯誤處理，不代表立體場景已通過驗收。
