# VietOrder Web POS

依照 `docs/` 內的 PRD、API、資料庫與匯出規格建立的本機可測 MVP。

## 本機測試

```bash
npm install
npm run dev
```

開啟 Vite 顯示的網址，預設為：

```text
http://127.0.0.1:5173
```

## 手機/平板 LAN 測試

```bash
npm run dev:lan
```

同一個 Wi-Fi 內，用手機或平板開啟：

```text
http://你的電腦區網IP:5175
```

目前 MVP 使用瀏覽器 `localStorage`，適合單機或展示測試。正式多裝置營運需要後端 API 與共用資料庫，詳見 [docs/MOBILE_TABLET_ARCHITECTURE.md](docs/MOBILE_TABLET_ARCHITECTURE.md)。

## 測試帳號

所有示範帳號密碼皆為：

```text
ChangeMe123!
```

| 角色 | Email |
| --- | --- |
| 店主 | owner@vietorder.local |
| 店長 | manager@vietorder.local |
| 員工 | staff@vietorder.local |
| 廚房 | kitchen@vietorder.local |

## 已完成 MVP 流程

- 登入與角色導覽
- 商品與分類管理
- 商品與分類刪除管理
- 商品列表依分類群組化顯示
- 商品 CSV 匯入/匯出
- 註記與註記群組 CSV 匯入/匯出
- 員工 POS 下單
- 員工 POS 中文/越文切換
- 顧客 QR 菜單 `/menu`
- 顧客 QR 菜單中文、英文、越文、日文、韓文、泰文、馬來西亞文切換
- 訂單狀態、取消與結帳
- 廚房看板
- 每日營收儀表板
- 每日報表與 CSV 匯出
- 商品銷售排行
- localStorage 示範資料與重置

## 菜單與註記匯入/匯出

後台「商品管理」可匯出 `vietorder-products.csv`，欄位包含：

```text
id, category_name_zh, category_name_en, category_name_vi, category_name_ja, category_name_ko, category_name_th, category_name_ms, name_zh, name_en, name_vi, name_ja, name_ko, name_th, name_ms, price, description, image_url, sort_order, is_active
```

後台「註記管理」可分別匯出單一註記與註記群組：

```text
單一註記：id, label, label_en, label_vi, label_ja, label_ko, label_th, label_ms, sort_order, is_active
註記群組：id, name, product_names, note_labels, sort_order, is_active
```

`product_names` 與 `note_labels` 可用半形分號 `;` 或全形分號 `；` 分隔多個項目。匯入會以 `id` 優先更新既有資料，沒有 `id` 時會用商品中文名稱、註記名稱或群組名稱比對。

## 驗證

```bash
npm run test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

目前資料層使用瀏覽器 `localStorage`，方便本機立即驗證操作流程。後續若要正式部署，可依 `docs/DATABASE_SCHEMA.sql` 轉接 Prisma、SQLite/PostgreSQL 與 API route。
