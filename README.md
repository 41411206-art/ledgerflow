# LedgerFlow｜個人記帳儀表板 (GitHub Pages × Google 試算表)

一個沉穩深色（Dark Mode）金融科技風格的個人記帳儀表板，零建置步驟（Pure HTML/CSS/ES Modules），可直接部署在 **GitHub Pages** 瀏覽，並透過 **Google Apps Script (GAS)** 免費即時讀寫你自己的 **Google 試算表**。

---

## 核心特色

- **GitHub 公開預覽安全無虞（Demo 展示模式）**：未輸入連線密碼的訪客只會看到預設 Demo 範例資料（存在瀏覽器 `localStorage`），不會碰到你的真實試算表。
- **Google 試算表即時雙向同步**：連線你的 GAS Web App 網址與存取密碼（Token）後，所有新增、編輯、刪除都會即時寫入 Google 試算表的 `明細`、`帳戶`、`分類` 工作表。
- **電腦儀表板優先設計**：
  - **KPI 總覽卡片**：當月／全部期間總收入、總支出、淨結餘、儲蓄率與總資產淨額。
  - **互動圖表**：近 6 個月收支趨勢長條圖、支出分類佔比圓餅圖。
  - **多帳戶即時餘額**：支援現金、銀行帳戶、信用卡、LINE Pay / 電子支付，並支援「帳戶轉帳（例如領現、繳卡費）」。
  - **多欄位篩選明細表**：可依關鍵字、類型、分類、帳戶、日期區間與排序檢視，支援單筆編輯／刪除與一鍵匯出 CSV。
  - **自訂分類與帳戶**：內建台灣常用分類，亦可於介面新增刪除並同步至試算表。

---

## 專案結構

```text
├── index.html        # 主儀表板頁面與各操作彈窗
├── styles.css        # 深色金融科技風樣式表
├── js/
│   ├── app.js        # 狀態管理、餘額計算、篩選排序與 DOM 渲染
│   ├── api.js        # Demo (localStorage) 與 Google Apps Script API 串接
│   ├── charts.js     # Chart.js 趨勢圖與分類圓餅圖封裝
│   └── defaults.js   # 預設台灣分類、帳戶與 Demo 範例資料
└── gas/
    └── Code.gs       # Google Apps Script 後端程式（貼入試算表即可使用）
```

---

## 如何部署到 GitHub Pages（讓你在網路上瀏覽）

1. 在 GitHub 建立一個新的 Repository，將本專案全部檔案推上去（`main` 分支）。
2. 進入 Repository 的 **Settings → Pages**。
3. **Source** 選擇 `Deploy from a branch`，Branch 選 `main` / `/ (root)`，點擊 **Save**。
4. 等待約 30～60 秒，頁面頂部會出現你的 GitHub Pages 網址（例如 `https://<你的帳號>.github.io/<repo名稱>/`）。

---

## 如何串接你自己的 Google 試算表（5 分鐘完成）

1. 到 Google Drive 新增一份空白的 **Google 試算表**。
2. 點擊試算表上方選單 **擴充功能 → Apps Script**。
3. 將本專案 [`gas/Code.gs`](gas/Code.gs) 的內容完整貼上，覆蓋編輯器原本的程式碼。
4. 修改第 15 行的 `API_TOKEN` 為你自己設定的存取密碼：
   ```javascript
   const API_TOKEN = '改成你自己的秘密密碼';
   ```
5. 按 `Ctrl + S` 存檔，點擊右上角 **部署 → 新增部署作業**：
   - 類型選擇 **網頁應用程式**
   - 執行身分：**我**
   - 誰可以存取：**所有人**（所有 API 請求都必須帶正確 `API_TOKEN` 才會放行）
6. 完成 Google 帳號授權後，複製產生的 **網頁應用程式網址**（`https://script.google.com/macros/s/.../exec`）。
7. 打開你的 GitHub Pages 記帳頁面，點擊左側 **「連線我的試算表」**，貼上網址與密碼即可開始使用！首次連線時程式會自動建立 `明細`、`帳戶`、`分類` 三個工作表與預設資料。

> **更新 Code.gs 注意事項**：若日後修改過 Apps Script 程式碼，請務必使用 **「部署 → 管理部署作業 → 編輯 → 版本選『建立新版本』→ 部署」**，否則外部網址仍會執行舊版程式碼。

---

## 本機預覽

因瀏覽器對 ES Modules (`type="module"`) 的安全限制，本機預覽請使用簡易靜態伺服器（例如 Python 或 VS Code Live Server）：

```bash
python -m http.server 8080
```

接著在瀏覽器開啟 `http://localhost:8080` 即可。
