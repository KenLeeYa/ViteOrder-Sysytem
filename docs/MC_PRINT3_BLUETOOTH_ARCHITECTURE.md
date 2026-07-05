# MC-Print3 藍芽列印架構

## 結論

VietOrder 目前是 Web POS。若要讓平板或手機透過藍芽直接列印到 MC-Print3，正式營運建議採用「Bluetooth Companion App」架構：

1. Web POS / QR / 廚房流程照常建立訂單。
2. 系統把廚房單與收據放入 `/api/print-jobs` 列印佇列。
3. 平板或手機上的原生 Companion App 使用 StarXpand / StarIO10 SDK 連線 MC-Print3 藍芽。
4. Companion App 定期讀取 `/api/print-jobs?status=PENDING`。
5. App 列印完成後呼叫 `PATCH /api/print-jobs/:id` 回報 `PRINTED`。

這個方式可同時支援：

- 店內 LAN CloudPRNT 列印
- Android / iOS 平板手機藍芽列印
- 未來多台出單機、分店、廚房單/收據分流

## 為什麼不能只靠手機瀏覽器直接藍芽

Web Bluetooth 主要是 Bluetooth Low Energy GATT API，且屬於瀏覽器有限支援功能。iOS / iPadOS Safari 不原生支援 Web Bluetooth；Android Chrome 雖支援部分 Web Bluetooth，但熱感出單機常用的藍芽列印通訊不等於一般網頁可穩定存取的 BLE GATT 服務。

因此，若目標是正式營運穩定列印，不建議把 MC-Print3 藍芽列印做在一般瀏覽器網頁內。

## VietOrder 目前已提供的端點

待列印工作：

```text
GET /api/print-jobs?status=PENDING
```

列印完成回報：

```text
PATCH /api/print-jobs/:id
Content-Type: application/json

{ "status": "PRINTED" }
```

列印失敗回報：

```text
PATCH /api/print-jobs/:id
Content-Type: application/json

{ "status": "FAILED", "error": "Bluetooth disconnected" }
```

CloudPRNT 模式：

```text
POST /api/cloudprnt
GET /api/cloudprnt/job/:id
DELETE /api/cloudprnt/job/:id
```

## Companion App 建議

### Android

- 使用 StarXpand SDK for Android。
- 以藍芽搜尋或指定裝置名稱，例如 `mC-Print3-XXXXX`。
- 讀取 VietOrder LAN server，例如 `http://192.168.1.122:4175/api/print-jobs?status=PENDING`。
- 將 `payload` 轉成 Star printer command 後列印。
- 成功後 PATCH 回 `PRINTED`。

### iPad / iPhone

- 使用 StarXpand SDK for iOS。
- 先在 iOS 設定中與 MC-Print3 配對。
- App 透過 StarIO10 連線藍芽印表機。
- 與 Android 相同，從 VietOrder LAN server 拉取列印工作。

## 設定頁

`設定 > 外部整合 > MC-Print3` 新增：

- 列印連線模式：`CloudPRNT / LAN` 或 `Bluetooth Companion / 平板手機藍芽`
- 藍芽裝置名稱：例如 `mC-Print3-XXXXX`

這些設定是給後續 Companion App 使用。Web POS 仍會持續產生同一份列印佇列。

## 參考

- Star mC-Print3 官方手冊：藍芽配對可由 iOS / Android 裝置設定中選擇 `mC-Print3-XXXXX`
- StarXpand SDK 官方文件：提供 iOS / Android 使用 StarIO10 控制 Star Micronics 裝置
- MDN Web Bluetooth：Web Bluetooth 屬於 Limited availability，主要用於 Bluetooth Low Energy peripherals
- Can I use Web Bluetooth：iOS / iPadOS Safari 無原生支援
