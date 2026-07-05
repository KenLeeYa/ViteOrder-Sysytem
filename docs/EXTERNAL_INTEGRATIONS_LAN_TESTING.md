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

## 手機無法連線時的 QA 檢查

先確認正式伺服器有啟動：

```powershell
Get-NetTCPConnection -LocalPort 4175
```

正常會看到 `LocalAddress` 為 `0.0.0.0`，`State` 為 `Listen`。

在電腦上測試同一個區網網址：

```powershell
curl.exe -I http://你的電腦IP:4175
```

若電腦自己可以開、手機不能開，通常是 Windows 防火牆或 Wi-Fi 網路類型阻擋。請擇一處理：

1. 到 `Windows 安全性 > 防火牆與網路保護 > 允許應用程式通過防火牆`，允許 `Node.js JavaScript Runtime` 在私人網路與公用網路通過。
2. 或用系統管理員身分開啟 PowerShell，執行：

```powershell
New-NetFirewallRule -DisplayName "VietOrder POS LAN 4175" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 4175 -Profile Private,Public
```

3. 若店內 Wi-Fi 可調整，建議把目前連線網路改成 `私人網路`，再重新測試手機網址。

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
