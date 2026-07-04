import { Download } from "lucide-react";
import { useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { PageHeader } from "../components/PageHeader";
import { buildDailyReportCsv, downloadCsv } from "../lib/csv";
import { resolveReportRange, todayInputValue, type ReportPeriod } from "../lib/dates";
import { paymentLabel } from "../lib/labels";
import { formatMoney } from "../lib/money";
import { productRankingForRange, rangeReport } from "../lib/report";
import { useStore } from "../lib/store";

export function DailyReportPage() {
  const { data } = useStore();
  const today = todayInputValue();
  const [period, setPeriod] = useState<ReportPeriod>("day");
  const [anchor, setAnchor] = useState(today);
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  const range = resolveReportRange(period, anchor, customStart, customEnd);
  const report = rangeReport(data, range.start, range.end);

  return (
    <section>
      <PageHeader title="銷售報表" eyebrow="Sales Report">
        <div className="segmented inline">
          {[
            ["day", "日"],
            ["week", "週"],
            ["month", "月"],
            ["custom", "自訂"],
          ].map(([value, label]) => (
            <button key={value} className={period === value ? "active" : ""} onClick={() => setPeriod(value as ReportPeriod)}>
              {label}
            </button>
          ))}
        </div>
        {period === "custom" ? (
          <>
            <input type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} />
            <input type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} />
          </>
        ) : (
          <input type="date" value={anchor} onChange={(event) => setAnchor(event.target.value)} />
        )}
        <button className="secondary-button" onClick={() => downloadCsv(`vietorder-report-${range.start}-${range.end}.csv`, buildDailyReportCsv(data, range.start, range.end))}>
          <Download size={17} />
          CSV
        </button>
      </PageHeader>
      <p className="range-caption">統計區間：{report.date}</p>
      <div className="metric-grid compact">
        <MetricCard label="總銷售" value={formatMoney(report.grossSales)} />
        <MetricCard label="折扣" value={formatMoney(report.discountAmount)} tone="warn" />
        <MetricCard label="淨銷售" value={formatMoney(report.netSales)} tone="good" />
        <MetricCard label="平均客單" value={formatMoney(report.averageTicketSize)} />
      </div>
      <div className="panel">
        <h2>付款統計</h2>
        <div className="data-table">
          <div className="table-head"><span>方式</span><span>金額</span><span>筆數</span></div>
          {report.paymentBreakdown.map((payment) => (
            <div className="table-row" key={payment.method}>
              <span>{paymentLabel[payment.method]}</span>
              <span>{formatMoney(payment.amount)}</span>
              <span>{payment.count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2>訂單明細</h2>
        <div className="data-table four">
          <div className="table-head"><span>單號</span><span>來源</span><span>狀態</span><span>金額</span></div>
          {[...report.paidOrders, ...report.cancelledOrders].map((order) => (
            <div className="table-row" key={order.id}>
              <span>{order.orderNo}</span>
              <span>{order.source}</span>
              <span>{order.status}</span>
              <span>{formatMoney(order.finalAmount)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ProductReportPage() {
  const { data } = useStore();
  const today = todayInputValue();
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const ranking = productRankingForRange(data.orders, start, end);

  return (
    <section>
      <PageHeader title="商品銷售排行" eyebrow="Product Ranking">
        <input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
      </PageHeader>
      <div className="panel">
        <div className="data-table five">
          <div className="table-head"><span>排名</span><span>商品</span><span>越文</span><span>數量</span><span>營收</span></div>
          {ranking.map((product) => (
            <div className="table-row" key={product.productNameZh}>
              <span>{product.rankByQuantity}</span>
              <span>{product.productNameZh}</span>
              <span>{product.productNameVi || "-"}</span>
              <span>{product.quantity}</span>
              <span>{formatMoney(product.revenue)}</span>
            </div>
          ))}
        </div>
        {ranking.length === 0 && <p className="empty-state">此區間尚無已結帳訂單</p>}
      </div>
    </section>
  );
}
