# VietOrder Web POS

## Build and Mobile App Usage

### Local web development

```bash
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

### Phone and tablet LAN development

```bash
npm run dev:lan
```

Open from phone or tablet:

```text
http://YOUR_COMPUTER_LAN_IP:5175
```

### Multi-device LAN restaurant testing

```bash
npm run serve:lan
```

Open from POS, kitchen tablet, manager tablet, or customer QR device:

```text
http://YOUR_COMPUTER_LAN_IP:4175
```

### Production web build

```bash
npm run build
npm run preview
```

### PWA test

```bash
npm run build
npm run preview:lan
```

Install testing should be done from localhost or an HTTPS origin. LAN IP testing is useful for layout and flow checks, but most browsers require HTTPS for full PWA install behavior.

### Android Capacitor build

```bash
npm run build
npx cap sync android
npx cap open android
```

### Android debug APK build

Windows PowerShell:

```powershell
cd android
.\gradlew.bat assembleDebug
```

macOS/Linux:

```bash
cd android
./gradlew assembleDebug
```

More details are in [docs/BUILD_AND_APP_PACKAGING.md](docs/BUILD_AND_APP_PACKAGING.md).

### Playwright E2E testing

Playwright browser, mobile viewport, LAN, PWA, CI, feature scanner, and HAR sanitizer setup is documented in [docs/PLAYWRIGHT_SETUP.md](docs/PLAYWRIGHT_SETUP.md).

### iCHEF feature scan workflow

Safe manual-login iCHEF feature scanning and analysis is documented in [docs/ICHEF_SCAN_WORKFLOW.md](docs/ICHEF_SCAN_WORKFLOW.md).

## LAN-first, SaaS-ready Architecture

The next architecture direction is documented before implementation so the current POS, QR menu, kitchen board, LAN mode, and demo/local mode can be protected during migration.

Phase 1 documentation:

- [SaaS architecture](docs/SAAS_ARCHITECTURE.md)
- [LAN-first production mode](docs/LAN_FIRST_PRODUCTION_MODE.md)
- [Multi-tenant database schema plan](docs/DATABASE_MULTI_TENANT_SCHEMA.md)
- [API security requirements](docs/API_SECURITY_REQUIREMENTS.md)
- [OWASP security mapping](docs/SECURITY_OWASP_MAPPING.md)
- [ASVS checklist](docs/ASVS_CHECKLIST.md)
- [Offline sync and idempotency](docs/OFFLINE_SYNC_AND_IDEMPOTENCY.md)
- [Realtime SSE design](docs/REALTIME_SYNC_SSE.md)
- [LAN/SaaS deployment plan](docs/DEPLOYMENT_LAN_AND_SAAS.md)
- [Backup and disaster recovery runbook](docs/BACKUP_DR_RUNBOOK.md)
- [Printer and notification architecture](docs/PRINTER_NOTIFICATION_ARCHITECTURE.md)
- [OpenAPI draft](docs/openapi.yaml)
- [Phase 2 database setup](docs/PHASE2_DATABASE_SETUP.md)
- [Phase 3 API scaffold](docs/PHASE3_API_SCAFFOLD.md)
- [Phase 4-10 API foundation](docs/PHASE4_TO_10_API_FOUNDATION.md)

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

## 多裝置 LAN 營運模式

顧客手機 QR、櫃台訂單列表與廚房看板要連動時，請使用同一個 LAN 伺服器網址，不要分別開各自的 `localhost`。

```bash
npm run serve:lan
```

這個模式會先建置正式版，再用 `server.mjs` 提供前端與 `/api/data` 共用資料 API。所有裝置連到同一個網址後，QR 客人送出的訂單會出現在櫃台訂單列表與廚房看板。資料會儲存在本機 `data/vietorder-data.json`，該資料檔不會提交到 Git。

同一個 Wi-Fi 內，用手機或平板開啟：

```text
http://你的電腦區網IP:4175
```

## 下一階段架構地基

目前已先加入總部、分店與列印工作佇列資料模型：

- `organization`：總部資料。
- `branches`：分店清單，店主可在設定頁新增、修改、刪除分店基本資料。
- `printJobs`：列印工作佇列，建立訂單會產生廚房單，結帳會產生收據。

LAN 伺服器提供列印工作 API，後續可讓 MC-Print3 的 CloudPRNT 代理服務或本機列印代理程式介接：

```text
GET /api/print-jobs?status=PENDING
PATCH /api/print-jobs/:id
```

`PATCH` body 範例：

```json
{ "status": "PRINTED" }
```

## 測試帳號

所有示範帳號密碼皆為：

```text
ChangeMe123!
```

| 角色 | Email |
| --- | --- |
| 總部店主 | hq-owner@vietorder.local |
| 總部店長 | hq-manager@vietorder.local |
| 總部員工 | hq-staff@vietorder.local |
| 總部廚房 | hq-kitchen@vietorder.local |
| 分店一店主 | br01-owner@vietorder.local |
| 分店一店長 | br01-manager@vietorder.local |
| 分店一員工 | br01-staff@vietorder.local |
| 分店一廚房 | br01-kitchen@vietorder.local |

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
- QR 客人送單後可在手機頁面收到可取餐提示，瀏覽器允許時會發送 Web Notification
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
註記群組：id, name, product_names, note_labels, selection_mode, is_required, sort_order, is_active
```

`product_names` 與 `note_labels` 可用半形分號 `;` 或全形分號 `；` 分隔多個項目。匯入會以 `id` 優先更新既有資料，沒有 `id` 時會用商品中文名稱、註記名稱或群組名稱比對。

`selection_mode` 可填 `SINGLE` 或 `MULTIPLE`，`is_required` 可填 `true` 或 `false`。例如「湯河粉口味」可設定為 `SINGLE + true`，客人必須選一項；加料或客製化調整可設定為 `MULTIPLE + false`，客人可選多項或不選。

## 取餐通知建議

目前已支援客人送單後保持 QR 菜單頁面開啟時，廚房把訂單點到「可取餐」會在手機頁面顯示提示；若瀏覽器允許通知，也會送出 Web Notification。

正式營運若希望客人關掉頁面後仍收到通知，建議後續採用：

- PWA Web Push：適合維持網頁體驗，但 iOS/Android 權限與安裝流程要另外設計。
- LINE Messaging API：台灣顧客接受度高，可用訂單編號或電話綁定通知。
- 簡訊：最穩但有簡訊費用，適合高價或預訂訂單。

## 驗證

```bash
npm run test
npm run build
npm run test:e2e
npm audit --audit-level=moderate
```

目前資料層使用瀏覽器 `localStorage`，方便本機立即驗證操作流程。後續若要正式部署，可依 `docs/DATABASE_SCHEMA.sql` 轉接 Prisma、SQLite/PostgreSQL 與 API route。
