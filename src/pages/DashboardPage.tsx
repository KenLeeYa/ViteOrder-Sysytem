import { Download } from "lucide-react";
import { useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { PageHeader } from "../components/PageHeader";
import { buildDailyReportCsv, downloadCsv } from "../lib/csv";
import { paymentLabel } from "../lib/labels";
import { resolveReportRange, todayInputValue, type ReportPeriod } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { rangeReport } from "../lib/report";
import { useStore } from "../lib/store";

export function DashboardPage() {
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
      <PageHeader title="營收儀表板" eyebrow="Dashboard">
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
          匯出 CSV
        </button>
      </PageHeader>
      <p className="range-caption">統計區間：{report.date}</p>
      <div className="metric-grid">
        <MetricCard label="總銷售" value={formatMoney(report.grossSales)} />
        <MetricCard label="折扣" value={formatMoney(report.discountAmount)} tone="warn" />
        <MetricCard label="淨銷售" value={formatMoney(report.netSales)} tone="good" />
        <MetricCard label="已結帳訂單" value={`${report.paidOrderCount} 筆`} />
        <MetricCard label="平均客單" value={formatMoney(report.averageTicketSize)} />
        <MetricCard label="取消/作廢" value={`${report.cancelledOrderCount} 筆 · ${formatMoney(report.cancelledAmount)}`} tone="warn" />
      </div>
      <div className="two-column">
        <div className="panel">
          <h2>付款方式</h2>
          <div className="list-table">
            {report.paymentBreakdown.length === 0 && <p className="muted">尚無付款資料</p>}
            {report.paymentBreakdown.map((payment) => (
              <div className="row" key={payment.method}>
                <span>{paymentLabel[payment.method]}</span>
                <strong>{formatMoney(payment.amount)}</strong>
                <em>{payment.count} 筆</em>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>商品排行</h2>
          <div className="list-table">
            {report.topProducts.length === 0 && <p className="muted">尚無銷售資料</p>}
            {report.topProducts.map((product) => (
              <div className="row" key={product.productNameZh}>
                <span>{product.rankByQuantity}. {product.productNameZh}</span>
                <strong>{product.quantity} 份</strong>
                <em>{formatMoney(product.revenue)}</em>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
