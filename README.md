# 實驗室 3D 導覽

北科大工業工程與管理系智慧型製造系統實驗室（ISLab）管理空間的網頁 3D 導覽：運籌管理、自動化、機械手臂，含實景照片與數位雙生構想。純靜態網站，不需要後端，也不需要建置。

## 本機預覽

直接雙擊 `index.html` 會是空白，要開一個本機伺服器：

```
python -m http.server 8000
```

再開 http://localhost:8000 。

## 部署到 GitHub Pages

Settings → Pages → Source 選「Deploy from a branch」，Branch 選 `main`、資料夾選 `/ (root)`。

## 操作

往下捲動是導覽模式；`E` 切換自由探索、`O` 開目錄、`A` 自動播放、`F` 全螢幕。網址的 `#robot-1` 這類代號可直接跳到某一站。

## 資料夾

| 路徑 | 內容 |
| --- | --- |
| `data/labs.js` | 所有文字、導覽點、照片對應（最常改的檔案） |
| `photos/` | 設備實際照片 |
| `thumbs/` | 目錄縮圖，檔名是 `實驗室-序號.jpg`；增減導覽點要一起補 |
| `js/rooms/` | 三間實驗室的模型 |
| `js/main.js`、`js/kit.js` | 介面、鏡頭、建模工具 |
| `css/style.css` | 外觀 |
| `vendor/three/` | three.js 0.160（MIT 授權） |

字體從 Google Fonts 載入。

自由探索時按 `P`，主控台（F12）會印出目前的鏡頭位置，可貼到 `data/labs.js` 新增導覽點。

## 備註

- 尺寸是依照片估計；自動化實驗室沒有場地照片，配置是示意。
- 數位雙生是概念展示，點雲、路徑和動作是示意。
- `photos/` 有幾張拍到同學，換照片時保持檔名就不用改程式。
