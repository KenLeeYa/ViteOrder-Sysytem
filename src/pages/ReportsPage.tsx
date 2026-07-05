import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { MetricCard } from "../components/MetricCard";
import { PageHeader } from "../components/PageHeader";
import { buildDailyReportCsv, buildProductSalesCsv, downloadCsv } from "../lib/csv";
import { resolveReportRange, todayInputValue, type ReportPeriod } from "../lib/dates";
import { paymentLabel } from "../lib/labels";
import { formatMoney } from "../lib/money";
import { productSalesStatistics, rangeReport } from "../lib/report";
import { HEADQUARTERS_STORE_ID, isHeadquartersData, useStore } from "../lib/store";
import type { AppData, Branch } from "../lib/types";

function branchStorageKey(branchId: string) {
  return branchId === HEADQUARTERS_STORE_ID ? "vietorder-data-v1" : `vietorder-data-v1-${branchId}`;
}

function readBranchData(branch: Branch, currentData: AppData) {
  if (branch.id === currentData.store.id) return currentData;
  const raw = localStorage.getItem(branchStorageKey(branch.id));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppData;
  } catch {
    return null;
  }
}

function combineBranchData(base: AppData, sources: AppData[]) {
  const uniqueById = <T extends { id: string }>(items: T[]) => [...new Map(items.map((item) => [item.id, item])).values()];
  return {
    ...base,
    orders: sources.flatMap((source) => source.orders || []),
    payments: sources.flatMap((source) => source.payments || []),
    products: uniqueById(sources.flatMap((source) => source.products || [])),
    categories: uniqueById(sources.flatMap((source) => source.categories || [])),
  };
}

function BranchReportSelector({ branches, value, onChange }: { branches: Branch[]; value: string; onChange: (value: string) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="ALL">全部分店</option>
      {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
    </select>
  );
}

function RangeControls({
  period,
  setPeriod,
  anchor,
  setAnchor,
  customStart,
  setCustomStart,
  customEnd,
  setCustomEnd,
}: {
  period: ReportPeriod;
  setPeriod: (value: ReportPeriod) => void;
  anchor: string;
  setAnchor: (value: string) => void;
  customStart: string;
  setCustomStart: (value: string) => void;
  customEnd: string;
  setCustomEnd: (value: string) => void;
}) {
  return (
    <>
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
    </>
  );
}

export function DailyReportPage() {
  const { data } = useStore();
  const canViewBranches = isHeadquartersData(data);
  const branches = canViewBranches ? data.branches.filter((branch) => branch.isActive) : [];
  const [branchFilter, setBranchFilter] = useState(canViewBranches ? "ALL" : data.store.id);
  const branchData = useMemo(() => canViewBranches ? branches.map((branch) => ({ branch, data: readBranchData(branch, data) })).filter((item) => item.data) : [], [canViewBranches, branches, data]);
  const selectedBranchData = branchFilter === "ALL" ? branchData.map((item) => item.data!) : branchData.filter((item) => item.branch.id === branchFilter).map((item) => item.data!);
  const reportData = canViewBranches ? combineBranchData(data, selectedBranchData.length ? selectedBranchData : [data]) : data;
  const today = todayInputValue();
  const [period, setPeriod] = useState<ReportPeriod>("day");
  const [anchor, setAnchor] = useState(today);
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  const range = resolveReportRange(period, anchor, customStart, customEnd);
  const report = rangeReport(reportData, range.start, range.end);
  const branchReports = canViewBranches ? branchData.map((item) => ({ branch: item.branch, report: rangeReport(item.data!, range.start, range.end) })) : [];

  return (
    <section>
      <PageHeader title="銷售日報" eyebrow="Sales Report">
        {canViewBranches && <BranchReportSelector branches={branches} value={branchFilter} onChange={setBranchFilter} />}
        <RangeControls period={period} setPeriod={setPeriod} anchor={anchor} setAnchor={setAnchor} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />
        <button className="secondary-button" onClick={() => downloadCsv(`vietorder-report-${branchFilter}-${range.start}-${range.end}.csv`, buildDailyReportCsv(reportData, range.start, range.end))}>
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
      {canViewBranches && (
        <div className="panel">
          <h2>分店營收統計</h2>
          <div className="data-table four">
            <div className="table-head"><span>分店</span><span>淨銷售</span><span>訂單數</span><span>平均客單</span></div>
            {branchReports.map(({ branch, report }) => (
              <div className="table-row" key={branch.id}>
                <span>{branch.name}</span>
                <span>{formatMoney(report.netSales)}</span>
                <span>{report.paidOrderCount}</span>
                <span>{formatMoney(report.averageTicketSize)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="panel">
        <h2>結帳模組統計</h2>
        <div className="data-table">
          <div className="table-head"><span>收款方式</span><span>金額</span><span>筆數</span></div>
          {report.paymentBreakdown.map((payment) => (
            <div className="table-row" key={payment.method}>
              <span>{data.store.paymentMethods.find((method) => method.id === payment.method)?.label || paymentLabel[payment.method] || payment.method}</span>
              <span>{formatMoney(payment.amount)}</span>
              <span>{payment.count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2>訂單明細</h2>
        <div className="data-table four">
          <div className="table-head"><span>訂單</span><span>來源</span><span>狀態</span><span>金額</span></div>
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
  const canViewBranches = isHeadquartersData(data);
  const branches = canViewBranches ? data.branches.filter((branch) => branch.isActive) : [];
  const [branchFilter, setBranchFilter] = useState(canViewBranches ? "ALL" : data.store.id);
  const branchData = useMemo(() => canViewBranches ? branches.map((branch) => ({ branch, data: readBranchData(branch, data) })).filter((item) => item.data) : [], [canViewBranches, branches, data]);
  const selectedBranchData = branchFilter === "ALL" ? branchData.map((item) => item.data!) : branchData.filter((item) => item.branch.id === branchFilter).map((item) => item.data!);
  const reportData = canViewBranches ? combineBranchData(data, selectedBranchData.length ? selectedBranchData : [data]) : data;
  const today = todayInputValue();
  const [period, setPeriod] = useState<ReportPeriod>("day");
  const [anchor, setAnchor] = useState(today);
  const [customStart, setCustomStart] = useState(today);
  const [customEnd, setCustomEnd] = useState(today);
  const range = resolveReportRange(period, anchor, customStart, customEnd);
  const stats = productSalesStatistics(reportData, range.start, range.end);
  const branchProductStats = canViewBranches ? branchData.map((item) => ({ branch: item.branch, report: rangeReport(item.data!, range.start, range.end) })) : [];

  return (
    <section>
      <PageHeader title="銷售統計" eyebrow="Sales Statistics">
        {canViewBranches && <BranchReportSelector branches={branches} value={branchFilter} onChange={setBranchFilter} />}
        <RangeControls period={period} setPeriod={setPeriod} anchor={anchor} setAnchor={setAnchor} customStart={customStart} setCustomStart={setCustomStart} customEnd={customEnd} setCustomEnd={setCustomEnd} />
        <button className="secondary-button" onClick={() => downloadCsv(`vietorder-product-sales-${branchFilter}-${range.start}-${range.end}.csv`, buildProductSalesCsv(reportData, range.start, range.end))}>
          <Download size={17} />
          CSV
        </button>
      </PageHeader>
      <p className="range-caption">統計區間：{range.start === range.end ? range.start : `${range.start} ~ ${range.end}`}</p>
      {canViewBranches && (
        <div className="panel">
          <h2>分店銷售統計</h2>
          <div className="data-table four">
            <div className="table-head"><span>分店</span><span>淨銷售</span><span>訂單數</span><span>平均客單</span></div>
            {branchProductStats.map(({ branch, report }) => (
              <div className="table-row" key={branch.id}>
                <span>{branch.name}</span>
                <span>{formatMoney(report.netSales)}</span>
                <span>{report.paidOrderCount}</span>
                <span>{formatMoney(report.averageTicketSize)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="panel">
        <h2>分類群組統計</h2>
        <div className="data-table four">
          <div className="table-head"><span>分類</span><span>品項數</span><span>銷售數量</span><span>營收</span></div>
          {stats.groupRows.map((group) => (
            <div className="table-row" key={group.categoryId}>
              <span>{group.categoryName}</span>
              <span>{group.productCount}</span>
              <span>{group.quantity}</span>
              <span>{formatMoney(group.revenue)}</span>
            </div>
          ))}
        </div>
        {stats.groupRows.length === 0 && <p className="empty-state">尚無分類銷售資料</p>}
      </div>
      <div className="panel">
        <h2>單品銷售統計</h2>
        <div className="data-table five">
          <div className="table-head"><span>排名</span><span>商品</span><span>分類</span><span>數量</span><span>營收</span></div>
          {stats.productRows.map((product) => (
            <div className="table-row" key={`${product.productId}-${product.productNameZh}`}>
              <span>{product.rankByQuantity}</span>
              <span>{product.productNameZh}</span>
              <span>{product.categoryName}</span>
              <span>{product.quantity}</span>
              <span>{formatMoney(product.revenue)}</span>
            </div>
          ))}
        </div>
        {stats.productRows.length === 0 && <p className="empty-state">尚無單品銷售資料</p>}
      </div>
    </section>
  );
}
