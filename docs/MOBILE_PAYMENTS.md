# 行動支付串接規格

本系統已將 LINE Pay 與街口支付放進「設定 > 外部整合」與「設定 > 結帳模組」，可分別啟用或停用，並可把平台對應到收款方式，讓後續營收統計可以分開計算。

## LINE Pay 需要提供

- LINE Pay 商家帳號開通
- Channel ID
- Channel Secret
- 正式 HTTPS 網域
- Confirm / Return URL，例如 `https://your-domain.com/payment/linepay/confirm`

LINE Pay Online API v3 為 HTTPS API，正式付款流程會由後端建立付款請求，再將客戶手機導向 LINE Pay 付款頁，付款完成後由 confirm URL 回到系統更新訂單付款狀態。

官方文件：https://developers-pay.line.me/online-api-v3

## 街口支付需要提供

- 街口支付商家帳號開通
- Store ID
- API Key
- Secret Key
- 正式 HTTPS 網域
- 付款完成返回 URL

街口支付線上支付建立訂單後會回傳付款網址，手機可導向街口支付 App 或付款頁，桌機和平板則可使用 QR Code 頁面。

官方文件：https://open-doc.jkos.com/

## 建議後端流程

1. 客戶 QR 送出訂單，系統產生未付款訂單。
2. 客戶按 LINE Pay 或街口支付。
3. 前端呼叫後端 `/api/payments/{provider}/request`。
4. 後端依設定檔讀取憑證並向金流建立付款。
5. 客戶導向金流付款頁。
6. 金流完成後呼叫 confirm/return endpoint。
7. 後端驗證付款狀態，將訂單標記為已結帳，並記錄收款方式。

## 測試注意事項

- 正式金流必須使用 HTTPS，區網 `http://192.168.x.x` 只能測 UI 與設定流程。
- Channel Secret、API Secret 不應放在前端 bundle，正式版要改由後端或雲端環境變數保存。
- 若要上線實收款，需先向 LINE Pay 與街口支付申請商家串接資格與測試/正式憑證。
