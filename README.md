# Finger Fighters 指尖對決

用食指和中指在擂台上走位、踢擊、格擋，搶先拿下兩回合就獲勝。遊戲支援同機雙人、挑戰電腦和組合技練習，可用鍵盤或螢幕上的按鈕操作。

## 開始遊戲

下載儲存庫後，用支援 WebGL 2 的瀏覽器開啟根目錄的 `index.html`。這個檔案已經包含遊戲、3D 模型和 Three.js，可離線遊玩。主選單可切換三種模式，電腦對手可選簡單、一般或困難。

## 操作

| 動作 | P1 紅方 | P2 藍方 |
| --- | --- | --- |
| 向左、向右 | A、D | ←、→ |
| 前衝 | D D | ← ← |
| 後撤 | A A | → → |
| 跳躍 | W | ↑ |
| 戳、踢 | F、G | L、K |
| 按住格擋 | S | ↓ |
| 使用道具 | H | J |

同一方向在 0.32 秒內連按兩下即可衝刺。可以在衝刺時提早輸入攻擊，也可以在第一擊命中後插入衝刺。按擋可停下。按 P 或 Esc 暫停。

| 連招 | P1 按鍵順序 | P2 按鍵順序 |
| --- | --- | --- |
| 前衝三連擊 | D D F F G | ← ← L L K |
| 後撤連環踢 | A A G G | → → K K |
| 衝刺追擊 | F D D G | L ← ← K |
| 升空追擊 | G F G | K L K |

練習模式會顯示目標、實際輸入與命中結果。按 R 重試，按 `[` 或 `]` 換招。遊戲內的問號按鈕可查看完整招式表與道具說明。

## 開發

使用 Node.js 20 以上版本，在專案根目錄執行下列指令。

```sh
npm ci
npm run build
```

建置會更新 `index.html`，並產生預設選擇雙人對戰的 `dist/duel.html` 和直接進入練習的 `dist/practice.html`。

- `src/shell.html` 包含介面與樣式。
- `src/scene.js`、`src/skin.js`、`src/fighter.js` 負責擂台、手部造型和動作。
- `src/combat.js`、`src/combos.js`、`src/dash.js` 負責戰鬥判定、連招和衝刺。
- `build.cjs` 依順序組合共用作用域的程式碼，再用 esbuild 打包。

手部模型已隨原始碼附上。若要重新生成，請在 Python 環境安裝 numpy、scipy、scikit-image 和 fast-simplification，切換至 `src` 目錄後執行 `python ../tools/sculpt.py` 和 `python ../tools/open-palm.py`，再回到根目錄重新建置。

## 測試

```sh
npx playwright install chromium
npm test
```

也可設定 `CHROMIUM_PATH` 使用本機 Chromium。測試涵蓋雙方的衝刺、連招、觸控、格擋、練習模式與不同尺寸的版面。測試截圖會寫入 `test-results/`。

## 第三方元件

遊戲使用 [Three.js](https://threejs.org/)，離線 HTML 內含其 MIT 授權聲明。
