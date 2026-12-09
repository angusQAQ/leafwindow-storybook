# 素材與來源

- `assets/original/`：由使用者提供的《誰在葉子上開窗？》PDF 直接渲染，保留原書完整圖文。不得將此原書對照誤稱為動畫。
- `assets/art/`：直接抽取原書內嵌插畫。原書角色圖只用作 image 生成的造型參考及逐跨頁校對；目前人物使用另行生成的分件紙偶素材。
- `assets/ui/leaf-button.png`：2026-12-08 以內建 image_gen 生成，真正透明背景；用於按鈕底圖及字葉。標籤使用獨立的 HTML 文字。原始提示見 `assets/ui/leaf-button-prompt.txt`。
- `assets/ui/bee.png`：以內建 image_gen 生成的透明紙藝蜜蜂，原始提示見 `assets/ui/bee-prompt.txt`。
- `assets/ui/paper.svg`：舊版程式纖維背景，主介面和立體場景已改用生成的書本／UI 印刷素材。
- `assets/generated/`：所有類別均先生成 image，再映射到真正三維紙片。包括角色設定與完整人物動作格、書本／UI 印刷、環境、植物及種植工具。輪廓從實際透明像素辨識，避免生成分格略有偏移時裁斷素材；每一人物格均保留完整身體，不使用分件或關節變形。書本、花盆和家具另以摺面建構體積。完整提示見該資料夾的 prompts.json。
- `vendor/three.module.js`、`vendor/three.core.js`：Three.js 0.180.0，MIT，https://github.com/mrdoob/three.js/blob/r180/LICENSE 。本機保存，不依賴 CDN。
- `vendor/paper-motion.js`：Papercraft skill，MIT，Copyright (c) 2026 Shikhar。用於鉸鏈彈簧及動作曲線。
- `menu.js`：Lucian UX/UI Prompt #475，MIT，Copyright (c) 2026 Seokwoooo，https://lucianlabs.dev/uxui-prompt/#475 。移植選單結構、展開動態與鍵盤操作，改用本書字體、配色與功能。#336 尚未移植，葉窗目前使用原生 dialog。
- 草字部詞語的字體：優先使用裝置的 BiauKai、BiauKaiHK、BiauKaiTC、DFKai-SB／標楷體，尚未附帶可散布字型。目標 iPhone、iPad 的實際標楷體字形仍須實機核對；若沒有該字體，不能視為字體驗收通過。
- 聲音：Azure Speech 香港粵語音檔尚未生成；背景音樂由使用者後續提供。沒有使用其他遊戲的音樂或自動選用瀏覽器聲線。

## 使用的 skills

Papercraft、design-style、lucian-uxui、imagegen、modern-chinese-norm；plan 用於前期計畫。這些是製作指引，並非網站執行時連線載入的功能。

參考專案：https://github.com/chy0282/immersive-storybook 。僅參考立體書頁、分層紙片及互動狀態的結構，沒有搬用該專案的遊戲素材。


本次改版的正面蜜蜂、窗外遠景和地墊印圖均以內建 ImageGen 重新生成。正面蜜蜂位於 `assets/ui/bee-front.png`。遠景沿透明輪廓製成立體紙板，地墊貼在書頁表面，分別使用 `assets/generated/hills.png` 和 `assets/generated/mat.png`。一般文字使用裝置上的繁體中文黑體。

翻頁、立體舞台與對白排版參考《長大以後做甚麼》的書脊轉軸、分層紙景及實色說話卡。本站沿用自己的 Three.js 場景、原書角色和文字。[參考作品原始碼](https://github.com/chy0282/immersive-storybook/blob/main/index.html)

本次加入 `assets/generated/scene-props.png`（窗簾、坐墊、籃子、陽台花叢、木凳及水壺）及 `assets/generated/dou-wave.png`（豆豆的六格整身揮手動作）。兩張圖均用內建 ImageGen 製作。場景配件按跨頁配置，豆豆每一格均獨立製成完整紙片。

封面水彩圖 `assets/ui/cover-background.jpg` 與書名貼圖 `assets/ui/story-title.png` 以內建 ImageGen 製作。水彩圖用於全站背景，書名貼圖用於書封和頁首。一般繁體中文字使用粉圓體（Huninn，SIL Open Font License）。[字型來源](https://github.com/justfont/open-huninn-font)

陽台日夜動畫的月亮和星星使用 `assets/generated/balcony-moon.png`。恩恩和豆豆的畫畫動作分別使用 `en-drawing.png` 和 `dou-drawing.png`，每張圖含六格完整人物。三張圖片均以內建 ImageGen 製作。兩半窗簾使用原有窗簾圖獨立裁切，並固定於同一個窗框的兩側。

豆豆轉身看窗、兩個孩子指向莖和恩恩舉起畫本的完整紙片，分別使用新生成的 `dou-window.png`、`stem-pointing.png` 和 `en-show-notebook.png`。種植跨頁重用原有的手繪花盆、植物及工具。花盆以多邊形紙殼製成立體模型，Canvas 2D 負責拖曳圖像及倒土、播種、澆水和灑下陽光的動畫。
