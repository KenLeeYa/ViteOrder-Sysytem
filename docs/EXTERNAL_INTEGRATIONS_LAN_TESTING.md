# 外部整合同網路測試

本文件用於測試 MC-Print3、foodpanda、Uber Eats 在同一個 Wi-Fi / LAN 環境下與 VietOrder 的連線。

## 啟動正式營運伺服器

```bash
npm run serve:lan
```

查詢電腦區網 IP：

```powershell
ipconfig
```

假設電腦 IP 是 `192.168.1.20`，手機、平板與同網路裝置開：

```text
http://192.168.1.20:4175
```

## MC-Print3 CloudPRNT

1. 進入系統 `設定 > 外部整合`，確認 MC-Print3 已啟用。
2. 從瀏覽器開啟 MC-Print3 的 Web Configuration。
3. 將 CloudPRNT Service 設為 `ENABLE`。
4. Server URL 輸入：

```text
http://192.168.1.20:4175/api/cloudprnt
```

5. Polling time 可先設 `5` 秒，User Name / Password 先留空。
6. 儲存並重啟印表機設定。
7. 在 POS 或 QR 送出一張訂單，印表機會透過 CloudPRNT 取走廚房單。

可用電腦先檢查待列印佇列：

```powershell
Invoke-RestMethod "http://127.0.0.1:4175/api/print-jobs?status=PENDING"
```

也可模擬 CloudPRNT 輪詢：

```powershell
Invoke-RestMethod -Method POST "http://127.0.0.1:4175/api/cloudprnt" -ContentType "application/json" -Body "{}"
```

若回傳 `jobReady: true`，表示系統有待列印工作。

## foodpanda 接單測試

先在 `設定 > 外部整合` 啟用 foodpanda 的接收訂單。若有設定 Webhook Secret，測試時需加上 `x-vietorder-webhook-secret` header。

```powershell
Invoke-RestMethod -Method POST "http://127.0.0.1:4175/api/external/foodpanda/orders" -ContentType "application/json" -Body '{"order_id":"fp-test-1","items":[{"name":"測試餐點","quantity":1,"price":120}],"order_total":120,"note":"不要辣"}'
```

送出後到 `訂單` 與 `廚房` 頁面確認會出現來源為 foodpanda 的外送訂單。

## Uber Eats 接單測試

先在 `設定 > 外部整合` 啟用 Uber Eats 的接收訂單。若有設定 Webhook Secret，測試時需加上 `x-vietorder-webhook-secret` header。

```powershell
Invoke-RestMethod -Method POST "http://127.0.0.1:4175/api/external/ubereats/webhooks" -ContentType "application/json" -Body '{"event_type":"order.notification","order_id":"uber-test-1","items":[{"title":"測試餐點","quantity":1,"price":120}],"total":120}'
```

送出後到 `訂單` 與 `廚房` 頁面確認會出現來源為 Uber Eats 的外送訂單。

## 菜單與註記 Payload 測試

foodpanda：

```text
http://192.168.1.20:4175/api/external/menu/foodpanda
```

Uber Eats：

```text
http://192.168.1.20:4175/api/external/menu/ubereats
```

正式同步到平台仍需平台核准、OAuth/API 憑證、商家或分店 ID。現在的 `/api/external/menu/:platform` 會輸出系統分類、商品、註記群組與單選/多選規則，作為正式串接上傳 API 的資料來源。
