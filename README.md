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
- 員工 POS 下單
- 顧客 QR 菜單 `/menu`
- 訂單狀態、取消與結帳
- 廚房看板
- 每日營收儀表板
- 每日報表與 CSV 匯出
- 商品銷售排行
- localStorage 示範資料與重置

## 驗證

```bash
npm run test
npm run build
npm audit --audit-level=moderate
```

目前資料層使用瀏覽器 `localStorage`，方便本機立即驗證操作流程。後續若要正式部署，可依 `docs/DATABASE_SCHEMA.sql` 轉接 Prisma、SQLite/PostgreSQL 與 API route。
