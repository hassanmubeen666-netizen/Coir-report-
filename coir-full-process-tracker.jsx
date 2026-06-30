import { useState, useEffect } from "react";
import {
  Plus, X, Search, Package, Truck, Factory, ShoppingCart,
  AlertTriangle, Trash2, LayoutDashboard, Clock, Droplet, Box,
  Wallet, FileText, Printer, Fuel, Wrench, Zap, Users, Car,
} from "lucide-react";

const fiberBrown = "#7A5230";
const huskTan = "#C8A06A";
const cream = "#F4EEE2";
const ink = "#2B2118";
const moss = "#5C7A52";
const rust = "#B5502E";
const plum = "#6b4f8a";
const line = "#e0d5c0";

const HUSK_PER_BALE = 600;
const HUSK_PER_CONTAINER = 8000;
const KG_PER_BLOCK = 5;
const BALE_KG = 35;
const REST_DAYS = 30;

const EXPENSE_CATEGORIES = [
  { id: "Labour", icon: Users, color: "#9a7434" },
  { id: "Diesel", icon: Fuel, color: rust },
  { id: "Machine spares & service", icon: Wrench, color: plum },
  { id: "Vehicle spares & service", icon: Car, color: "#3a7ca5" },
  { id: "Electricity", icon: Zap, color: "#b58a00" },
  { id: "Other", icon: Wallet, color: "#8a7a64" },
];

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function today() { return new Date().toISOString().slice(0, 10); }
function money(n) { return "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }
function daysSince(dateStr) { return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000); }

const inputStyle = { width: "100%", border: `1px solid ${line}`, borderRadius: 8, padding: "10px 12px", fontSize: 14, outline: "none", fontFamily: "inherit", background: "#fdfbf7" };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "#8a7a64", marginBottom: 6, display: "block" };
const saveBtn = (valid, bg = fiberBrown) => ({ marginTop: 8, background: valid ? bg : "#d8cdb9", color: "#fff", border: "none", borderRadius: 8, padding: "12px 0", fontWeight: 700, fontSize: 14 });

const KEYS = {
  purchases: "coirv2:purchases",
  fibreBatches: "coirv2:fibreBatches",
  dustBatches: "coirv2:dustBatches",
  containers: "coirv2:containers",
  curingBatches: "coirv2:curingBatches",
  cocopeatBatches: "coirv2:cocopeatBatches",
  fibreSales: "coirv2:fibreSales",
  cocopeatSales: "coirv2:cocopeatSales",
  rawDustSales: "coirv2:rawDustSales",
  expenses: "coirv2:expenses",
  invoices: "coirv2:invoices",
};

export default function CoirFullTracker() {
  const [data, setData] = useState({
    purchases: [], fibreBatches: [], dustBatches: [], containers: [],
    curingBatches: [], cocopeatBatches: [], fibreSales: [], cocopeatSales: [], rawDustSales: [],
    expenses: [], invoices: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      const next = {};
      await Promise.all(Object.entries(KEYS).map(async ([k, key]) => {
        try {
          const r = await window.storage.get(key, false);
          next[k] = r ? JSON.parse(r.value) : [];
        } catch { next[k] = []; }
      }));
      setData(next);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    Object.entries(KEYS).forEach(([k, key]) => {
      window.storage.set(key, JSON.stringify(data[k]), false).catch(() => {});
    });
  }, [data, loaded]);

  function update(key, fn) {
    setData((prev) => ({ ...prev, [key]: fn(prev[key]) }));
  }

  // ---- derived ----
  const huskPurchased = data.purchases.reduce((s, p) => s + p.count, 0);
  const huskUsedFibre = data.fibreBatches.reduce((s, b) => s + b.huskUsed, 0);
  const huskUsedDust = data.dustBatches.reduce((s, b) => s + b.huskUsed, 0);
  const huskStock = huskPurchased - huskUsedFibre - huskUsedDust;

  const balesProduced = data.fibreBatches.reduce((s, b) => s + b.bales, 0);
  const balesSold = data.fibreSales.reduce((s, x) => s + x.bales, 0);
  const fibreStockBales = balesProduced - balesSold;

  const activeContainers = data.containers.filter((c) => c.status === "active").sort((a, b) => a.createdDate.localeCompare(b.createdDate));
  const readyContainers = activeContainers.filter((c) => daysSince(c.createdDate) >= REST_DAYS);
  const restingContainers = activeContainers.filter((c) => daysSince(c.createdDate) < REST_DAYS);

  const dryDustCollected = data.curingBatches.reduce((s, b) => s + b.weightKg, 0);
  const dryDustUsed = data.cocopeatBatches.reduce((s, b) => s + b.dustUsed, 0);
  const dryDustStock = dryDustCollected - dryDustUsed;

  const cocopeatProducedKg = data.cocopeatBatches.reduce((s, b) => s + b.outputKg, 0);
  const cocopeatSoldKg = data.cocopeatSales.reduce((s, x) => s + x.kg, 0);
  const cocopeatStockKg = cocopeatProducedKg - cocopeatSoldKg;

  const totalHuskSpend = data.purchases.reduce((s, p) => s + p.amount, 0);
  const totalLaborCost = data.curingBatches.reduce((s, b) => s + b.laborCost, 0);
  const totalRevenue = [...data.fibreSales, ...data.cocopeatSales, ...data.rawDustSales].reduce((s, x) => s + x.amount, 0);
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0);
  const profit = totalRevenue - totalHuskSpend - totalLaborCost - totalExpenses;
  const expensesByCategory = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: data.expenses.filter((e) => e.category === c.id).reduce((s, e) => s + e.amount, 0),
  }));

  // ---- actions ----
  function addPurchase(p) { update("purchases", (prev) => [{ ...p, id: uid(), ts: Date.now() }, ...prev]); setModal(null); }

  function addFibreBatch(b) {
    update("fibreBatches", (prev) => [{ ...b, id: uid(), ts: Date.now() }, ...prev]);
    setModal(null);
  }

  function addDustBatch(b) {
    const newContainers = Array.from({ length: b.containers }, () => ({
      id: uid(), batchId: b.id, createdDate: b.date, status: "active",
    }));
    update("dustBatches", (prev) => [{ ...b, id: uid(), ts: Date.now() }, ...prev]);
    update("containers", (prev) => [...newContainers, ...prev]);
    setModal(null);
  }

  function startCuring(c) {
    const toCure = activeContainers.slice(0, c.containersUsed).map((x) => x.id);
    update("containers", (prev) => prev.map((x) => (toCure.includes(x.id) ? { ...x, status: "cured" } : x)));
    update("curingBatches", (prev) => [{ ...c, id: uid(), ts: Date.now(), laborCost: c.weightKg * c.rate }, ...prev]);
    setModal(null);
  }

  function sellRawContainers(s) {
    const toSell = activeContainers.slice(0, s.containers).map((x) => x.id);
    update("containers", (prev) => prev.map((x) => (toSell.includes(x.id) ? { ...x, status: "sold_raw" } : x)));
    update("rawDustSales", (prev) => [{ ...s, id: uid(), ts: Date.now() }, ...prev]);
    setModal(null);
  }

  function addCocopeatBatch(b) { update("cocopeatBatches", (prev) => [{ ...b, id: uid(), ts: Date.now() }, ...prev]); setModal(null); }
  function addFibreSale(s) { update("fibreSales", (prev) => [{ ...s, id: uid(), ts: Date.now() }, ...prev]); setModal(null); }
  function addCocopeatSale(s) { update("cocopeatSales", (prev) => [{ ...s, id: uid(), ts: Date.now() }, ...prev]); setModal(null); }
  function addExpense(e) { update("expenses", (prev) => [{ ...e, id: uid(), ts: Date.now() }, ...prev]); setModal(null); }
  function addInvoice(inv) {
    const num = `INV-${String(data.invoices.length + 1).padStart(4, "0")}`;
    update("invoices", (prev) => [{ ...inv, id: uid(), ts: Date.now(), invoiceNo: num }, ...prev]);
    setModal(null);
  }

  function removeRow(key, id) { update(key, (prev) => prev.filter((x) => x.id !== id)); }

  const tabs = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "purchase", label: "Husk", icon: Truck },
    { id: "fibre", label: "Fibre", icon: Factory },
    { id: "dust", label: "Dust & curing", icon: Droplet },
    { id: "cocopeat", label: "Cocopeat", icon: Box },
    { id: "sales", label: "Sales", icon: ShoppingCart },
    { id: "expenses", label: "Expenses", icon: Wallet },
    { id: "billing", label: "Billing", icon: FileText },
  ];

  return (
    <div style={{ minHeight: "100vh", background: cream, color: ink, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@500;700&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .fraunces { font-family: 'Fraunces', serif; }
        button { cursor: pointer; font-family: inherit; }
        ::placeholder { color: #9c8a73; }
      `}</style>

      <header style={{ background: fiberBrown, color: cream, padding: "20px 20px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: huskTan, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Package size={20} color={fiberBrown} />
          </div>
          <div>
            <div className="fraunces" style={{ fontSize: 20, fontWeight: 700 }}>KMMR Industries</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>Husk → bales · dust → cocopeat</div>
          </div>
        </div>
      </header>

      <nav style={{ display: "flex", background: "#fff", borderBottom: `1px solid ${line}`, position: "sticky", top: 0, zIndex: 5, overflowX: "auto" }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: "1 0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "10px 12px", border: "none", background: "transparent", borderBottom: tab === t.id ? `2px solid ${rust}` : "2px solid transparent", color: tab === t.id ? rust : "#8a7a64", fontWeight: 600, fontSize: 11 }}>
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </nav>

      <main style={{ padding: 16, paddingBottom: 100 }}>
        {tab === "dashboard" && (
          <Dashboard
            huskStock={huskStock}
            fibreStockBales={fibreStockBales}
            restingCount={restingContainers.length}
            readyCount={readyContainers.length}
            dryDustStock={dryDustStock}
            cocopeatStockKg={cocopeatStockKg}
            totalHuskSpend={totalHuskSpend}
            totalLaborCost={totalLaborCost}
            totalRevenue={totalRevenue}
            totalExpenses={totalExpenses}
            profit={profit}
            data={data}
          />
        )}

        {tab === "purchase" && (
          <ListSection title="Husk purchases" stockLabel={`Husk in stock: ${huskStock.toLocaleString()} husks`} onAdd={() => setModal("purchase")} addLabel="Log purchase" search={search} setSearch={setSearch}
            rows={data.purchases.filter((p) => p.supplier.toLowerCase().includes(search.toLowerCase()))}
            empty="No husk purchases logged yet."
            renderRow={(p) => <RowCard key={p.id} title={p.supplier} subtitle={p.date} right={`${p.count.toLocaleString()} husks`} rightSub={money(p.amount)} onDelete={() => removeRow("purchases", p.id)} />}
          />
        )}

        {tab === "fibre" && (
          <ListSection title="Coir fibre production" stockLabel={`Husk available: ${huskStock.toLocaleString()} · Bale stock: ${fibreStockBales} (${HUSK_PER_BALE} husks = 1 bale, ${BALE_KG}kg)`} onAdd={() => setModal("fibreBatch")} addLabel="Log batch" search={search} setSearch={setSearch}
            rows={data.fibreBatches}
            empty="No fibre batches logged yet."
            renderRow={(b) => <RowCard key={b.id} title={`${b.huskUsed.toLocaleString()} husks processed`} subtitle={b.date} right={`${b.bales} bales`} rightSub={`${b.bales * BALE_KG} kg`} onDelete={() => removeRow("fibreBatches", b.id)} />}
          />
        )}

        {tab === "dust" && (
          <DustTab
            huskStock={huskStock}
            restingContainers={restingContainers}
            readyContainers={readyContainers}
            dryDustStock={dryDustStock}
            dustBatches={data.dustBatches}
            curingBatches={data.curingBatches}
            rawDustSales={data.rawDustSales}
            onAddDustBatch={() => setModal("dustBatch")}
            onCure={() => setModal("cure")}
            onSellRaw={() => setModal("sellRaw")}
            removeRow={removeRow}
          />
        )}

        {tab === "cocopeat" && (
          <ListSection title="Cocopeat block production" stockLabel={`Dry dust available: ${dryDustStock.toLocaleString()} kg · Cocopeat stock: ${cocopeatStockKg.toLocaleString()} kg`} onAdd={() => setModal("cocopeatBatch")} addLabel="Log batch" search={search} setSearch={setSearch}
            rows={data.cocopeatBatches}
            empty="No cocopeat batches logged yet."
            renderRow={(b) => <RowCard key={b.id} title={`${b.dustUsed} kg dry dust used`} subtitle={b.date} right={`${b.outputKg} kg output`} rightSub={`≈ ${Math.floor(b.outputKg / KG_PER_BLOCK)} × ${KG_PER_BLOCK}kg blocks`} onDelete={() => removeRow("cocopeatBatches", b.id)} />}
          />
        )}

        {tab === "sales" && (
          <SalesTab
            fibreStockBales={fibreStockBales}
            cocopeatStockKg={cocopeatStockKg}
            activeContainers={activeContainers.length}
            fibreSales={data.fibreSales}
            cocopeatSales={data.cocopeatSales}
            rawDustSales={data.rawDustSales}
            search={search} setSearch={setSearch}
            onAddFibreSale={() => setModal("fibreSale")}
            onAddCocopeatSale={() => setModal("cocopeatSale")}
            onAddRawSale={() => setModal("sellRaw")}
            removeRow={removeRow}
          />
        )}

        {tab === "expenses" && (
          <ExpensesTab
            expenses={data.expenses}
            expensesByCategory={expensesByCategory}
            totalExpenses={totalExpenses}
            onAdd={() => setModal("expense")}
            removeRow={removeRow}
          />
        )}

        {tab === "billing" && (
          <BillingTab
            invoices={data.invoices}
            onAdd={() => setModal("invoice")}
            removeRow={removeRow}
          />
        )}
      </main>

      {modal === "purchase" && <PurchaseModal onClose={() => setModal(null)} onSave={addPurchase} />}
      {modal === "fibreBatch" && <FibreBatchModal huskStock={huskStock} onClose={() => setModal(null)} onSave={addFibreBatch} />}
      {modal === "dustBatch" && <DustBatchModal huskStock={huskStock} onClose={() => setModal(null)} onSave={addDustBatch} />}
      {modal === "cure" && <CureModal readyCount={readyContainers.length} restingCount={restingContainers.length} onClose={() => setModal(null)} onSave={startCuring} />}
      {modal === "sellRaw" && <SellRawModal activeCount={activeContainers.length} onClose={() => setModal(null)} onSave={sellRawContainers} />}
      {modal === "cocopeatBatch" && <CocopeatBatchModal dryDustStock={dryDustStock} onClose={() => setModal(null)} onSave={addCocopeatBatch} />}
      {modal === "fibreSale" && <FibreSaleModal fibreStockBales={fibreStockBales} onClose={() => setModal(null)} onSave={addFibreSale} />}
      {modal === "cocopeatSale" && <CocopeatSaleModal cocopeatStockKg={cocopeatStockKg} onClose={() => setModal(null)} onSave={addCocopeatSale} />}
      {modal === "expense" && <ExpenseModal onClose={() => setModal(null)} onSave={addExpense} />}
      {modal === "invoice" && <InvoiceModal stock={{ fibreStockBales, cocopeatStockKg, containers: activeContainers.length }} onClose={() => setModal(null)} onSave={addInvoice} />}
    </div>
  );
}

function Dashboard({ huskStock, fibreStockBales, restingCount, readyCount, dryDustStock, cocopeatStockKg, totalHuskSpend, totalLaborCost, totalRevenue, totalExpenses, profit, data }) {
  const recent = [
    ...data.purchases.map((x) => ({ ...x, kind: "purchase" })),
    ...data.fibreBatches.map((x) => ({ ...x, kind: "fibreBatch" })),
    ...data.dustBatches.map((x) => ({ ...x, kind: "dustBatch" })),
    ...data.curingBatches.map((x) => ({ ...x, kind: "curing" })),
    ...data.cocopeatBatches.map((x) => ({ ...x, kind: "cocopeatBatch" })),
    ...data.fibreSales.map((x) => ({ ...x, kind: "fibreSale" })),
    ...data.cocopeatSales.map((x) => ({ ...x, kind: "cocopeatSale" })),
    ...data.rawDustSales.map((x) => ({ ...x, kind: "rawSale" })),
    ...data.expenses.map((x) => ({ ...x, kind: "expense" })),
  ].sort((a, b) => b.ts - a.ts).slice(0, 10);

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
        <StockCard icon={Truck} label="Husk stock" value={`${huskStock.toLocaleString()}`} sub="husks" color={huskTan} />
        <StockCard icon={Factory} label="Coir fibre" value={`${fibreStockBales}`} sub="bales" color={fiberBrown} />
        <StockCard icon={Clock} label="Dust resting" value={`${restingCount} / ${readyCount}`} sub="resting / ready" color={plum} />
        <StockCard icon={Box} label="Cocopeat" value={`${cocopeatStockKg.toLocaleString()}`} sub="kg" color={moss} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <StockCard icon={Droplet} label="Dry dust" value={`${dryDustStock.toLocaleString()}`} sub="kg ready" color="#9a7434" />
        <StockCard icon={ShoppingCart} label="Net profit" value={money(profit)} sub="all-time" color={profit >= 0 ? moss : rust} />
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <SummaryPill label="Husk spend" value={money(totalHuskSpend)} color={rust} />
        <SummaryPill label="Curing labor" value={money(totalLaborCost)} color={rust} />
        <SummaryPill label="Other expenses" value={money(totalExpenses)} color={rust} />
        <SummaryPill label="Revenue" value={money(totalRevenue)} color={moss} />
      </div>

      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Recent activity</div>
      {recent.length === 0 && <EmptyBox text="Nothing logged yet. Start with a husk purchase." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {recent.map((r) => <ActivityRow key={r.id} item={r} />)}
      </div>
    </div>
  );
}

function ActivityRow({ item }) {
  const map = {
    purchase: { icon: Truck, bg: "#f6ecd9", color: "#9a7434", title: `Bought husk · ${item.supplier}`, right: `+${item.count.toLocaleString()} husks`, rc: moss },
    fibreBatch: { icon: Factory, bg: "#f3ece1", color: fiberBrown, title: "Fibre batch processed", right: `+${item.bales} bales` },
    dustBatch: { icon: Box, bg: "#ece4f3", color: plum, title: "Dust batch loaded", right: `+${item.containers} container(s)` },
    curing: { icon: Droplet, bg: "#e3eef6", color: "#3a7ca5", title: "Dry dust collected", right: `+${item.weightKg} kg`, sub2: `Labor: ${money(item.laborCost)}` },
    cocopeatBatch: { icon: Box, bg: "#e7efe3", color: moss, title: "Cocopeat blocks made", right: `+${item.outputKg} kg` },
    fibreSale: { icon: ShoppingCart, bg: "#f6e3da", color: rust, title: `Sold fibre · ${item.customer}`, right: `-${item.bales} bales`, rc: rust },
    cocopeatSale: { icon: ShoppingCart, bg: "#f6e3da", color: rust, title: `Sold cocopeat · ${item.customer}`, right: `-${item.kg} kg`, rc: rust },
    rawSale: { icon: ShoppingCart, bg: "#f6e3da", color: rust, title: `Sold raw dust · ${item.customer}`, right: `-${item.containers} container(s)`, rc: rust },
    expense: { icon: Wallet, bg: "#f6e3da", color: rust, title: `${item.category} expense`, right: `-${money(item.amount)}`, rc: rust },
  };
  const m = map[item.kind];
  if (!m) return null;
  const Icon = m.icon;
  return (
    <div style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: 30, height: 30, borderRadius: 8, background: m.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={15} color={m.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{m.title}</div>
        <div style={{ fontSize: 12, color: "#9c8a73" }}>{item.date}{m.sub2 ? ` · ${m.sub2}` : ""}</div>
      </div>
      <div style={{ fontWeight: 700, fontSize: 13, color: m.rc || ink, textAlign: "right" }}>{m.right}</div>
    </div>
  );
}

function StockCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 12, padding: 14 }}>
      <div style={{ width: 28, height: 28, borderRadius: 7, background: color, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
        <Icon size={15} color="#fff" />
      </div>
      <div style={{ fontSize: 12, color: "#9c8a73" }}>{label}</div>
      <div className="fraunces" style={{ fontSize: 19, fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#9c8a73" }}>{sub}</div>}
    </div>
  );
}

function SummaryPill({ label, value, color }) {
  return (
    <div style={{ flex: 1, minWidth: 100, background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ fontSize: 11, color: "#9c8a73" }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

function EmptyBox({ text }) {
  return <div style={{ textAlign: "center", color: "#9c8a73", padding: "30px 0", fontSize: 14, background: "#fff", border: `1px dashed ${line}`, borderRadius: 12 }}>{text}</div>;
}

function ListSection({ title, stockLabel, onAdd, addLabel, search, setSearch, rows, empty, renderRow }) {
  return (
    <div>
      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>{title}</div>
      <div style={{ fontSize: 12, color: "#9c8a73", marginBottom: 12 }}>{stockLabel}</div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "8px 10px", gap: 8 }}>
          <Search size={16} color="#9c8a73" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." style={{ border: "none", outline: "none", flex: 1, fontSize: 14, background: "transparent" }} />
        </div>
        <button onClick={onAdd} style={{ background: fiberBrown, color: cream, border: "none", borderRadius: 10, padding: "0 14px", display: "flex", alignItems: "center", gap: 6, fontWeight: 600, fontSize: 14 }}>
          <Plus size={16} /> {addLabel}
        </button>
      </div>
      {rows.length === 0 && <EmptyBox text={empty} />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{rows.map(renderRow)}</div>
    </div>
  );
}

function RowCard({ title, subtitle, right, rightSub, onDelete }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: 12, color: "#9c8a73" }}>{subtitle}</div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{right}</div>
        {rightSub && <div style={{ fontSize: 12, color: "#9c8a73" }}>{rightSub}</div>}
      </div>
      <button onClick={onDelete} style={{ background: "transparent", border: "none", color: "#c4b69e", padding: 4 }} aria-label="Delete"><Trash2 size={15} /></button>
    </div>
  );
}

function DustTab({ huskStock, restingContainers, readyContainers, dryDustStock, dustBatches, curingBatches, rawDustSales, onAddDustBatch, onCure, onSellRaw, removeRow }) {
  return (
    <div>
      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>Coir dust &amp; curing</div>
      <div style={{ fontSize: 12, color: "#9c8a73", marginBottom: 12 }}>
        {HUSK_PER_CONTAINER.toLocaleString()} husks = 1 container (5×6×10) · rests {REST_DAYS} days before curing
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <SummaryPill label="Resting" value={`${restingContainers.length} container(s)`} color={plum} />
        <SummaryPill label="Ready to cure" value={`${readyContainers.length} container(s)`} color={moss} />
        <SummaryPill label="Dry dust stock" value={`${dryDustStock.toLocaleString()} kg`} color="#9a7434" />
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        <button onClick={onAddDustBatch} style={{ flex: "1 1 140px", background: fiberBrown, color: cream, border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Plus size={14} /> Load dust batch</button>
        <button onClick={onCure} disabled={readyContainers.length === 0} style={{ flex: "1 1 140px", background: readyContainers.length ? "#3a7ca5" : "#d8cdb9", color: "#fff", border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Droplet size={14} /> Cure &amp; collect</button>
        <button onClick={onSellRaw} disabled={(restingContainers.length + readyContainers.length) === 0} style={{ flex: "1 1 140px", background: (restingContainers.length + readyContainers.length) ? rust : "#d8cdb9", color: "#fff", border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><ShoppingCart size={14} /> Sell raw</button>
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Dust batches</div>
      {dustBatches.length === 0 && <EmptyBox text="No dust batches loaded yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
        {dustBatches.map((b) => <RowCard key={b.id} title={`${b.huskUsed.toLocaleString()} husks loaded`} subtitle={b.date} right={`${b.containers} container(s)`} onDelete={() => removeRow("dustBatches", b.id)} />)}
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Curing &amp; collection log</div>
      {curingBatches.length === 0 && <EmptyBox text="No curing batches logged yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
        {curingBatches.map((b) => <RowCard key={b.id} title={`${b.containersUsed} container(s) cured`} subtitle={`${b.date} · ₹${b.rate}/kg labor`} right={`${b.weightKg} kg`} rightSub={`Labor: ${money(b.laborCost)}`} onDelete={() => removeRow("curingBatches", b.id)} />)}
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Raw dust sold direct</div>
      {rawDustSales.length === 0 && <EmptyBox text="No raw dust sales yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rawDustSales.map((s) => <RowCard key={s.id} title={s.customer} subtitle={s.date} right={`${s.containers} container(s)`} rightSub={money(s.amount)} onDelete={() => removeRow("rawDustSales", s.id)} />)}
      </div>
    </div>
  );
}

function SalesTab({ fibreStockBales, cocopeatStockKg, activeContainers, fibreSales, cocopeatSales, rawDustSales, search, setSearch, onAddFibreSale, onAddCocopeatSale, onAddRawSale, removeRow }) {
  const q = search.toLowerCase();
  return (
    <div>
      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>Sales</div>
      <div style={{ fontSize: 12, color: "#9c8a73", marginBottom: 12 }}>
        Fibre: {fibreStockBales} bales · Cocopeat: {cocopeatStockKg.toLocaleString()} kg · Raw dust: {activeContainers} container(s)
      </div>
      <div style={{ display: "flex", alignItems: "center", background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "8px 10px", gap: 8, marginBottom: 14 }}>
        <Search size={16} color="#9c8a73" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer..." style={{ border: "none", outline: "none", flex: 1, fontSize: 14, background: "transparent" }} />
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        <button onClick={onAddFibreSale} style={{ flex: "1 1 140px", background: fiberBrown, color: cream, border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13 }}>+ Fibre sale (bales)</button>
        <button onClick={onAddCocopeatSale} style={{ flex: "1 1 140px", background: moss, color: "#fff", border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13 }}>+ Cocopeat sale (kg)</button>
        <button onClick={onAddRawSale} style={{ flex: "1 1 140px", background: rust, color: "#fff", border: "none", borderRadius: 10, padding: "10px 0", fontWeight: 600, fontSize: 13 }}>+ Raw dust sale</button>
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Coir fibre (35kg bales)</div>
      {fibreSales.filter((s) => s.customer.toLowerCase().includes(q)).length === 0 && <EmptyBox text="No fibre sales yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
        {fibreSales.filter((s) => s.customer.toLowerCase().includes(q)).map((s) => <RowCard key={s.id} title={s.customer} subtitle={s.date} right={`${s.bales} bales`} rightSub={money(s.amount)} onDelete={() => removeRow("fibreSales", s.id)} />)}
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Cocopeat (kg)</div>
      {cocopeatSales.filter((s) => s.customer.toLowerCase().includes(q)).length === 0 && <EmptyBox text="No cocopeat sales yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
        {cocopeatSales.filter((s) => s.customer.toLowerCase().includes(q)).map((s) => <RowCard key={s.id} title={s.customer} subtitle={s.date} right={`${s.kg} kg`} rightSub={money(s.amount)} onDelete={() => removeRow("cocopeatSales", s.id)} />)}
      </div>

      <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Raw dust (direct container sale)</div>
      {rawDustSales.filter((s) => s.customer.toLowerCase().includes(q)).length === 0 && <EmptyBox text="No raw dust sales yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {rawDustSales.filter((s) => s.customer.toLowerCase().includes(q)).map((s) => <RowCard key={s.id} title={s.customer} subtitle={s.date} right={`${s.containers} container(s)`} rightSub={money(s.amount)} onDelete={() => removeRow("rawDustSales", s.id)} />)}
      </div>
    </div>
  );
}

function ExpensesTab({ expenses, expensesByCategory, totalExpenses, onAdd, removeRow }) {
  return (
    <div>
      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>Expenses</div>
      <div style={{ fontSize: 12, color: "#9c8a73", marginBottom: 12 }}>Labour, diesel, machine &amp; vehicle upkeep, electricity — total: {money(totalExpenses)}</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
        {expensesByCategory.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.id} style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 26, height: 26, borderRadius: 7, background: c.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={14} color="#fff" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11, color: "#9c8a73" }}>{c.id}</div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{money(c.total)}</div>
              </div>
            </div>
          );
        })}
      </div>

      <button onClick={onAdd} style={{ width: "100%", background: fiberBrown, color: cream, border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 16 }}>
        <Plus size={16} /> Log expense
      </button>

      {expenses.length === 0 && <EmptyBox text="No expenses logged yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {expenses.map((e) => <RowCard key={e.id} title={e.category} subtitle={`${e.date}${e.note ? " · " + e.note : ""}`} right={money(e.amount)} onDelete={() => removeRow("expenses", e.id)} />)}
      </div>
    </div>
  );
}

function BillingTab({ invoices, onAdd, removeRow }) {
  const [printing, setPrinting] = useState(null);
  return (
    <div>
      <div className="fraunces" style={{ fontSize: 15, fontWeight: 700, marginBottom: 2 }}>Billing &amp; e-way bill</div>
      <div style={{ fontSize: 12, color: "#9c8a73", marginBottom: 12 }}>
        Generates a GST-ready tax invoice with all the e-way bill fields (GSTIN, vehicle, transporter, distance, HSN). Print or export it, then key it into the government e-way bill portal — this app doesn't submit directly to the EWB system since that needs your GSP/portal login.
      </div>

      <button onClick={onAdd} style={{ width: "100%", background: fiberBrown, color: cream, border: "none", borderRadius: 10, padding: "12px 0", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 16 }}>
        <Plus size={16} /> New invoice
      </button>

      {invoices.length === 0 && <EmptyBox text="No invoices created yet." />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {invoices.map((inv) => (
          <div key={inv.id} style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 10, padding: "10px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{inv.invoiceNo} · {inv.buyerName}</div>
                <div style={{ fontSize: 12, color: "#9c8a73" }}>{inv.date} · Vehicle {inv.vehicleNo || "—"}</div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{money(inv.items.reduce((s, i) => s + i.qty * i.rate, 0))}</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button onClick={() => setPrinting(inv)} style={{ flex: 1, background: "#3a7ca5", color: "#fff", border: "none", borderRadius: 8, padding: "8px 0", fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Printer size={14} /> View / print
              </button>
              <button onClick={() => removeRow("invoices", inv.id)} style={{ background: "transparent", border: "none", color: "#c4b69e", padding: "0 6px" }}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>

      {printing && <InvoicePrintModal invoice={printing} onClose={() => setPrinting(null)} />}
    </div>
  );
}

function InvoicePrintModal({ invoice, onClose }) {
  const subtotal = invoice.items.reduce((s, i) => s + i.qty * i.rate, 0);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(43,33,24,0.55)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} id="invoice-print-area" style={{ background: "#fff", width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", borderRadius: 12, padding: 22, color: ink, fontSize: 13 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          <div>
            <div className="fraunces" style={{ fontSize: 18, fontWeight: 700 }}>Tax Invoice</div>
            <div style={{ color: "#9c8a73" }}>{invoice.invoiceNo} · {invoice.date}</div>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#9c8a73" }}><X size={20} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14, borderTop: `1px solid ${line}`, borderBottom: `1px solid ${line}`, padding: "12px 0" }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>Seller</div>
            <div>{invoice.sellerName || "—"}</div>
            <div style={{ color: "#9c8a73" }}>GSTIN: {invoice.sellerGstin || "—"}</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>Buyer</div>
            <div>{invoice.buyerName}</div>
            <div style={{ color: "#9c8a73" }}>GSTIN: {invoice.buyerGstin || "—"}</div>
            <div style={{ color: "#9c8a73" }}>{invoice.buyerAddress || ""}</div>
          </div>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 14 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${line}`, textAlign: "left" }}>
              <th style={{ padding: "4px 4px" }}>Item</th>
              <th style={{ padding: "4px 4px" }}>HSN</th>
              <th style={{ padding: "4px 4px", textAlign: "right" }}>Qty</th>
              <th style={{ padding: "4px 4px", textAlign: "right" }}>Rate</th>
              <th style={{ padding: "4px 4px", textAlign: "right" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it, idx) => (
              <tr key={idx} style={{ borderBottom: `1px solid ${line}` }}>
                <td style={{ padding: "6px 4px" }}>{it.name}</td>
                <td style={{ padding: "6px 4px" }}>{it.hsn || "—"}</td>
                <td style={{ padding: "6px 4px", textAlign: "right" }}>{it.qty} {it.unit}</td>
                <td style={{ padding: "6px 4px", textAlign: "right" }}>{money(it.rate)}</td>
                <td style={{ padding: "6px 4px", textAlign: "right" }}>{money(it.qty * it.rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ textAlign: "right", marginBottom: 16, fontWeight: 700, fontSize: 15 }}>Total: {money(subtotal)}</div>

        <div style={{ fontWeight: 700, marginBottom: 6 }}>E-way bill details</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, color: "#5a4d3c", marginBottom: 18 }}>
          <div>Transport mode: {invoice.transportMode || "—"}</div>
          <div>Vehicle no: {invoice.vehicleNo || "—"}</div>
          <div>Transporter: {invoice.transporterName || "—"}</div>
          <div>Distance: {invoice.distanceKm ? `${invoice.distanceKm} km` : "—"}</div>
          <div>From: {invoice.fromPlace || "—"}</div>
          <div>To: {invoice.toPlace || "—"}</div>
        </div>

        <button onClick={() => window.print()} style={{ width: "100%", background: fiberBrown, color: cream, border: "none", borderRadius: 8, padding: "12px 0", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Printer size={16} /> Print invoice
        </button>
      </div>
    </div>
  );
}

function ModalShell({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(43,33,24,0.45)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 50 }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 20, paddingBottom: 28, maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div className="fraunces" style={{ fontSize: 18, fontWeight: 700 }}>{title}</div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#9c8a73" }}><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PurchaseModal({ onClose, onSave }) {
  const [supplier, setSupplier] = useState("");
  const [count, setCount] = useState("");
  const [rate, setRate] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const amount = (Number(count) || 0) * (Number(rate) || 0);
  const valid = supplier.trim() && Number(count) > 0;
  return (
    <ModalShell title="Log husk purchase" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div><label style={labelStyle}>Supplier</label><input style={inputStyle} value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="e.g. Kannan Coconut Traders" autoFocus /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Number of husks</label><input style={inputStyle} type="number" min="0" value={count} onChange={(e) => setCount(e.target.value)} placeholder="0" /></div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Rate / husk</label><input style={inputStyle} type="number" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" /></div>
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Amount: <strong style={{ color: ink }}>{money(amount)}</strong></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. truck no." /></div>
        <button onClick={() => valid && onSave({ supplier: supplier.trim(), count: Number(count), rate: Number(rate) || 0, amount, date, note })} disabled={!valid} style={saveBtn(valid)}>Save purchase</button>
      </div>
    </ModalShell>
  );
}

function FibreBatchModal({ huskStock, onClose, onSave }) {
  const [huskUsed, setHuskUsed] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const n = Number(huskUsed) || 0;
  const bales = Math.floor(n / HUSK_PER_BALE);
  const exceeds = n > huskStock;
  const valid = n > 0 && !exceeds;
  return (
    <ModalShell title="Log fibre batch" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Husk available: <strong style={{ color: ink }}>{huskStock.toLocaleString()}</strong> · {HUSK_PER_BALE} husks = 1 bale ({BALE_KG}kg)</div>
        <div><label style={labelStyle}>Husks used</label><input style={inputStyle} type="number" min="0" value={huskUsed} onChange={(e) => setHuskUsed(e.target.value)} placeholder="0" autoFocus />
          {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Exceeds husk stock</div>}
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Output: <strong style={{ color: ink }}>{bales} bales</strong> ({bales * BALE_KG} kg)</div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ huskUsed: n, bales, date, note })} disabled={!valid} style={saveBtn(valid)}>Save batch</button>
      </div>
    </ModalShell>
  );
}

function DustBatchModal({ huskStock, onClose, onSave }) {
  const [huskUsed, setHuskUsed] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const n = Number(huskUsed) || 0;
  const containers = Math.floor(n / HUSK_PER_CONTAINER);
  const exceeds = n > huskStock;
  const valid = n > 0 && !exceeds;
  return (
    <ModalShell title="Log dust batch" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Husk available: <strong style={{ color: ink }}>{huskStock.toLocaleString()}</strong> · {HUSK_PER_CONTAINER.toLocaleString()} husks = 1 container</div>
        <div><label style={labelStyle}>Husks used</label><input style={inputStyle} type="number" min="0" value={huskUsed} onChange={(e) => setHuskUsed(e.target.value)} placeholder="0" autoFocus />
          {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Exceeds husk stock</div>}
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Output: <strong style={{ color: ink }}>{containers} container(s)</strong> (5×6×10) — will start a {REST_DAYS}-day rest</div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ huskUsed: n, containers, date, note })} disabled={!valid} style={saveBtn(valid)}>Save batch</button>
      </div>
    </ModalShell>
  );
}

function CureModal({ readyCount, restingCount, onClose, onSave }) {
  const [containersUsed, setContainersUsed] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [rate, setRate] = useState("1");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const c = Number(containersUsed) || 0;
  const exceeds = c > (readyCount + restingCount);
  const labor = (Number(weightKg) || 0) * (Number(rate) || 0);
  const valid = c > 0 && Number(weightKg) > 0 && !exceeds;
  return (
    <ModalShell title="Cure & collect dry dust" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Ready: <strong style={{ color: ink }}>{readyCount}</strong> · Still resting: <strong style={{ color: ink }}>{restingCount}</strong></div>
        <div><label style={labelStyle}>Containers used</label><input style={inputStyle} type="number" min="0" value={containersUsed} onChange={(e) => setContainersUsed(e.target.value)} placeholder="0" autoFocus />
          {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Not enough containers</div>}
        </div>
        <div><label style={labelStyle}>Dry dust collected (kg, weighed)</label><input style={inputStyle} type="number" min="0" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder="0" /></div>
        <div><label style={labelStyle}>Collection rate (₹/kg)</label><input style={inputStyle} type="number" min="0" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="1" /></div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Labor cost: <strong style={{ color: ink }}>{money(labor)}</strong></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. collector name" /></div>
        <button onClick={() => valid && onSave({ containersUsed: c, weightKg: Number(weightKg), rate: Number(rate) || 0, date, note })} disabled={!valid} style={saveBtn(valid, "#3a7ca5")}>Save & collect</button>
      </div>
    </ModalShell>
  );
}

function SellRawModal({ activeCount, onClose, onSave }) {
  const [customer, setCustomer] = useState("");
  const [containers, setContainers] = useState("");
  const [rate, setRate] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const c = Number(containers) || 0;
  const amount = c * (Number(rate) || 0);
  const exceeds = c > activeCount;
  const valid = customer.trim() && c > 0 && !exceeds;
  return (
    <ModalShell title="Sell raw dust (uncured)" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Containers available: <strong style={{ color: ink }}>{activeCount}</strong></div>
        <div><label style={labelStyle}>Buyer</label><input style={inputStyle} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Buyer name" autoFocus /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Containers</label><input style={inputStyle} type="number" min="0" value={containers} onChange={(e) => setContainers(e.target.value)} placeholder="0" />
            {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Not enough in stock</div>}
          </div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Rate / container</label><input style={inputStyle} type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" /></div>
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Amount: <strong style={{ color: ink }}>{money(amount)}</strong></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ customer: customer.trim(), containers: c, rate: Number(rate) || 0, amount, date, note })} disabled={!valid} style={saveBtn(valid, rust)}>Save sale</button>
      </div>
    </ModalShell>
  );
}

function CocopeatBatchModal({ dryDustStock, onClose, onSave }) {
  const [dustUsed, setDustUsed] = useState("");
  const [outputKg, setOutputKg] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const used = Number(dustUsed) || 0;
  const exceeds = used > dryDustStock;
  const valid = used > 0 && Number(outputKg) > 0 && !exceeds;
  return (
    <ModalShell title="Log cocopeat block batch" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Dry dust available: <strong style={{ color: ink }}>{dryDustStock.toLocaleString()} kg</strong> · {KG_PER_BLOCK}kg blocks</div>
        <div><label style={labelStyle}>Dry dust used (kg)</label><input style={inputStyle} type="number" min="0" value={dustUsed} onChange={(e) => { setDustUsed(e.target.value); if (!outputKg) setOutputKg(e.target.value); }} placeholder="0" autoFocus />
          {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Exceeds dry dust stock</div>}
        </div>
        <div><label style={labelStyle}>Cocopeat output (kg)</label><input style={inputStyle} type="number" min="0" value={outputKg} onChange={(e) => setOutputKg(e.target.value)} placeholder="0" /></div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>≈ {Math.floor((Number(outputKg) || 0) / KG_PER_BLOCK)} blocks of {KG_PER_BLOCK}kg</div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ dustUsed: used, outputKg: Number(outputKg), date, note })} disabled={!valid} style={saveBtn(valid, moss)}>Save batch</button>
      </div>
    </ModalShell>
  );
}

function FibreSaleModal({ fibreStockBales, onClose, onSave }) {
  const [customer, setCustomer] = useState("");
  const [bales, setBales] = useState("");
  const [rate, setRate] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const b = Number(bales) || 0;
  const amount = b * (Number(rate) || 0);
  const exceeds = b > fibreStockBales;
  const valid = customer.trim() && b > 0 && !exceeds;
  return (
    <ModalShell title="Log fibre sale" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Bale stock: <strong style={{ color: ink }}>{fibreStockBales}</strong> ({BALE_KG}kg each)</div>
        <div><label style={labelStyle}>Customer</label><input style={inputStyle} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name" autoFocus /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Bales</label><input style={inputStyle} type="number" min="0" value={bales} onChange={(e) => setBales(e.target.value)} placeholder="0" />
            {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Exceeds stock</div>}
          </div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Rate / bale</label><input style={inputStyle} type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" /></div>
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Amount: <strong style={{ color: ink }}>{money(amount)}</strong></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ customer: customer.trim(), bales: b, rate: Number(rate) || 0, amount, date, note })} disabled={!valid} style={saveBtn(valid, rust)}>Save sale</button>
      </div>
    </ModalShell>
  );
}

function CocopeatSaleModal({ cocopeatStockKg, onClose, onSave }) {
  const [customer, setCustomer] = useState("");
  const [kg, setKg] = useState("");
  const [rate, setRate] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const k = Number(kg) || 0;
  const amount = k * (Number(rate) || 0);
  const exceeds = k > cocopeatStockKg;
  const valid = customer.trim() && k > 0 && !exceeds;
  return (
    <ModalShell title="Log cocopeat sale" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Cocopeat stock: <strong style={{ color: ink }}>{cocopeatStockKg.toLocaleString()} kg</strong></div>
        <div><label style={labelStyle}>Customer</label><input style={inputStyle} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer name" autoFocus /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Quantity (kg)</label><input style={inputStyle} type="number" min="0" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="0" />
            {exceeds && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: rust, marginTop: 4 }}><AlertTriangle size={13} /> Exceeds stock</div>}
          </div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Rate / kg</label><input style={inputStyle} type="number" min="0" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" /></div>
        </div>
        <div style={{ fontSize: 13, color: "#9c8a73" }}>Amount: <strong style={{ color: ink }}>{money(amount)}</strong></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        <button onClick={() => valid && onSave({ customer: customer.trim(), kg: k, rate: Number(rate) || 0, amount, date, note })} disabled={!valid} style={saveBtn(valid, moss)}>Save sale</button>
      </div>
    </ModalShell>
  );
}

function ExpenseModal({ onClose, onSave }) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].id);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const valid = Number(amount) > 0;
  return (
    <ModalShell title="Log expense" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <label style={labelStyle}>Category</label>
          <select style={inputStyle} value={category} onChange={(e) => setCategory(e.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}
          </select>
        </div>
        <div><label style={labelStyle}>Amount</label><input style={inputStyle} type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" autoFocus /></div>
        <div><label style={labelStyle}>Date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Note (optional)</label><input style={inputStyle} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. worker name / bill no." /></div>
        <button onClick={() => valid && onSave({ category, amount: Number(amount), date, note })} disabled={!valid} style={saveBtn(valid, rust)}>Save expense</button>
      </div>
    </ModalShell>
  );
}

function InvoiceModal({ stock, onClose, onSave }) {
  const [buyerName, setBuyerName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [sellerName, setSellerName] = useState("KMMR Industries");
  const [sellerGstin, setSellerGstin] = useState("");
  const [date, setDate] = useState(today());
  const [items, setItems] = useState([{ name: "Coir Fibre", hsn: "5305", qty: "", unit: "bale", rate: "" }]);
  const [transportMode, setTransportMode] = useState("Road");
  const [vehicleNo, setVehicleNo] = useState("");
  const [transporterName, setTransporterName] = useState("");
  const [distanceKm, setDistanceKm] = useState("");
  const [fromPlace, setFromPlace] = useState("");
  const [toPlace, setToPlace] = useState("");

  function updateItem(idx, field, val) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  }
  function addItemRow() {
    setItems((prev) => [...prev, { name: "Cocopeat", hsn: "5305", qty: "", unit: "kg", rate: "" }]);
  }
  function removeItemRow(idx) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  const valid = buyerName.trim() && items.length > 0 && items.every((it) => it.name.trim() && Number(it.qty) > 0 && Number(it.rate) >= 0);

  return (
    <ModalShell title="New invoice" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 12, color: "#9c8a73" }}>Stock: {stock.fibreStockBales} bales · {stock.cocopeatStockKg} kg cocopeat · {stock.containers} raw containers</div>

        <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Seller</div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Business name</label><input style={inputStyle} value={sellerName} onChange={(e) => setSellerName(e.target.value)} placeholder="Your company name" /></div>
          <div style={{ flex: 1 }}><label style={labelStyle}>GSTIN</label><input style={inputStyle} value={sellerGstin} onChange={(e) => setSellerGstin(e.target.value)} placeholder="22AAAAA0000A1Z5" /></div>
        </div>

        <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Buyer</div>
        <div><label style={labelStyle}>Name</label><input style={inputStyle} value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Buyer / company name" autoFocus /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>GSTIN</label><input style={inputStyle} value={buyerGstin} onChange={(e) => setBuyerGstin(e.target.value)} placeholder="GSTIN" /></div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Address</label><input style={inputStyle} value={buyerAddress} onChange={(e) => setBuyerAddress(e.target.value)} placeholder="City, state" /></div>
        </div>
        <div><label style={labelStyle}>Invoice date</label><input style={inputStyle} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>

        <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Items</div>
        {items.map((it, idx) => (
          <div key={idx} style={{ border: `1px solid ${line}`, borderRadius: 8, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <select style={{ ...inputStyle, flex: 1.4 }} value={it.name} onChange={(e) => updateItem(idx, "name", e.target.value)}>
                <option>Coir Fibre</option>
                <option>Cocopeat</option>
                <option>Raw Coir Dust</option>
              </select>
              <input style={{ ...inputStyle, flex: 0.8 }} value={it.hsn} onChange={(e) => updateItem(idx, "hsn", e.target.value)} placeholder="HSN" />
              {items.length > 1 && <button onClick={() => removeItemRow(idx)} style={{ background: "transparent", border: "none", color: "#c4b69e" }}><Trash2 size={16} /></button>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input style={inputStyle} type="number" min="0" value={it.qty} onChange={(e) => updateItem(idx, "qty", e.target.value)} placeholder="Qty" />
              <select style={inputStyle} value={it.unit} onChange={(e) => updateItem(idx, "unit", e.target.value)}>
                <option value="bale">bale</option>
                <option value="kg">kg</option>
                <option value="container">container</option>
              </select>
              <input style={inputStyle} type="number" min="0" value={it.rate} onChange={(e) => updateItem(idx, "rate", e.target.value)} placeholder="Rate" />
            </div>
          </div>
        ))}
        <button onClick={addItemRow} style={{ background: "#f3ece1", color: fiberBrown, border: "none", borderRadius: 8, padding: "8px 0", fontWeight: 600, fontSize: 13 }}>+ Add item</button>

        <div className="fraunces" style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>E-way bill / transport details</div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Transport mode</label>
            <select style={inputStyle} value={transportMode} onChange={(e) => setTransportMode(e.target.value)}>
              <option>Road</option><option>Rail</option><option>Air</option><option>Ship</option>
            </select>
          </div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Vehicle no.</label><input style={inputStyle} value={vehicleNo} onChange={(e) => setVehicleNo(e.target.value)} placeholder="TN-00-AB-0000" /></div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>Transporter</label><input style={inputStyle} value={transporterName} onChange={(e) => setTransporterName(e.target.value)} /></div>
          <div style={{ flex: 1 }}><label style={labelStyle}>Distance (km)</label><input style={inputStyle} type="number" min="0" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} /></div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={labelStyle}>From</label><input style={inputStyle} value={fromPlace} onChange={(e) => setFromPlace(e.target.value)} placeholder="Dispatch location" /></div>
          <div style={{ flex: 1 }}><label style={labelStyle}>To</label><input style={inputStyle} value={toPlace} onChange={(e) => setToPlace(e.target.value)} placeholder="Delivery location" /></div>
        </div>

        <button
          onClick={() => valid && onSave({
            buyerName: buyerName.trim(), buyerGstin, buyerAddress, sellerName, sellerGstin, date,
            items: items.map((it) => ({ ...it, qty: Number(it.qty), rate: Number(it.rate) })),
            transportMode, vehicleNo, transporterName, distanceKm, fromPlace, toPlace,
          })}
          disabled={!valid}
          style={saveBtn(valid)}
        >
          Create invoice
        </button>
      </div>
    </ModalShell>
  );
}
