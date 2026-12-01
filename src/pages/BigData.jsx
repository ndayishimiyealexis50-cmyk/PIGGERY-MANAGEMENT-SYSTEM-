import { useState } from 'react';
import KPI from './KPI';
import ProfitInsight from './ProfitInsight';
import FeedEfficiency from './FeedEfficiency';
import PigPerformance from './PigPerformance';
import AIPrediction from './AIPrediction';
import { C, S } from '../utils/constants';
import { calcPnL, fmtNum, fmtRWF } from '../utils/helpers';
import { getMarketPrice } from '../utils/market';

const TABS = [
  ['overview', '📊 Overview'],
  ['herd', '🐷 Herd'],
  ['finance', '💰 Finance'],
  ['health', '🏥 Health'],
  ['feed', '🌾 Feed'],
  ['breed', '🐖 Breeding'],
];
const STAGES = ['Piglet', 'Weaner', 'Grower', 'Finisher', 'Gilt', 'Sow', 'Boar'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function makeMonths() {
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return { key, label: `${MONTHS[date.getMonth()]} ${String(date.getFullYear()).slice(-2)}` };
  });
}

function MiniBars({ values, labels, color = C.accent, prefix = '', suffix = '' }) {
  const max = Math.max(...values.map(value => Math.abs(value)), 1);
  return (
    <div style={{ minWidth: 0 }}>
      {values.map((value, index) => (
        <div key={labels[index]} style={{ marginBottom: 9, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11, color: C.muted, marginBottom: 3 }}>
            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{labels[index]}</span>
            <span style={{ flexShrink: 0, fontWeight: 700, color: C.text }}>{prefix}{fmtNum(value)}{suffix}</span>
          </div>
          <div style={{ height: 8, background: C.elevated, borderRadius: 5, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min(Math.abs(value) / max * 100, 100)}%`,
              minWidth: value ? 3 : 0,
              background: value < 0 ? C.red : color,
              borderRadius: 5,
            }} />
          </div>
        </div>
      ))}
      {!values.length && <div style={{ color: C.faint, fontSize: 12 }}>No data available yet.</div>}
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <section style={{ ...S.card, minWidth: 0, boxSizing: 'border-box' }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 14 }}>{title}</div>
      {children}
    </section>
  );
}

export default function BigData({
  pigs = [],
  feeds = [],
  sales = [],
  logs = [],
  expenses = [],
  incomes = [],
  reproductions = [],
  stock = [],
  users = [],
  capital = {},
  ...props
}) {
  const [tab, setTab] = useState('overview');
  const active = pigs.filter(pig => pig.status === 'active');
  const sold = pigs.filter(pig => pig.status === 'sold');
  const approvedWorkers = users.filter(user => user.role === 'worker' && user.approved);
  const { profit } = calcPnL(capital, feeds, sales, expenses, incomes);
  const totalFeedKg = feeds.reduce((sum, item) => sum + (Number(item.kg) || 0), 0);
  const totalFeedCost = feeds.reduce((sum, item) => sum + (Number(item.cost) || 0), 0);
  const totalSick = logs.reduce((sum, item) => sum + (Number(item.sick) || 0), 0);
  const totalDeaths = logs.reduce((sum, item) => sum + (Number(item.deaths) || 0), 0);
  const farrowed = reproductions.filter(item => item.status === 'farrowed');
  const pregnant = reproductions.filter(item => item.status === 'pregnant');
  const totalPiglets = farrowed.reduce((sum, item) => sum + (Number(item.piglets) || 0), 0);
  const avgLitter = farrowed.length ? (totalPiglets / farrowed.length).toFixed(1) : '0';
  const months = makeMonths();
  const monthly = months.map(({ key }) => ({
    income: sales.filter(item => (item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.total) || 0), 0)
      + incomes.filter(item => (item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    expense: feeds.filter(item => (item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.cost) || 0), 0)
      + expenses.filter(item => (item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
  }));
  const stageCounts = STAGES.map(stage => ({
    stage,
    count: active.filter(pig => pig.stage === stage).length,
  })).filter(item => item.count > 0);
  const breedCounts = Object.entries(active.reduce((counts, pig) => {
    const breed = pig.breed || 'Unspecified';
    counts[breed] = (counts[breed] || 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]);
  const herdValue = active.reduce((sum, pig) => sum + getMarketPrice(pig.stage, pig.weight), 0);
  const sickRate = active.length ? (totalSick / active.length * 100).toFixed(1) : '0.0';
  const lowStock = stock.filter(item => Number(item.quantity) <= Number(item.minLevel));
  const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12, marginBottom: 14, minWidth: 0 };
  const chartGridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 14, minWidth: 0 };
  const predictionData = { pigs, feeds, sales, logs, expenses, incomes, reproductions, stock };

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: 960, minWidth: 0, margin: '0 auto', boxSizing: 'border-box', overflowX: 'hidden' }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ ...S.h1, display: 'flex', alignItems: 'center', gap: 9 }}>🧠 Big Data Analytics</div>
        <div style={S.sub}>Farm insights across herd, finance, health, feed, and breeding</div>
      </div>

      <div role="tablist" aria-label="Analytics sections" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            style={{
              padding: '7px 12px',
              borderRadius: 20,
              border: `1px solid ${tab === id ? C.accent : C.border}`,
              background: tab === id ? C.accent : 'transparent',
              color: tab === id ? 'var(--primary-text)' : C.muted,
              fontSize: 12,
              fontWeight: tab === id ? 700 : 500,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div style={gridStyle}>
            <KPI icon="🐷" label="Active Pigs" value={active.length} sub={`${sold.length} sold`} color={C.accent} />
            <KPI icon="💰" label="Net Profit" value={fmtRWF(profit)} sub={profit >= 0 ? 'Positive' : 'Negative'} color={profit >= 0 ? C.accent : C.red} />
            <KPI icon="📦" label="Herd Value" value={fmtRWF(herdValue)} sub="Market estimate" color="#7c3aed" />
            <KPI icon="🌾" label="Feed Cost" value={fmtRWF(totalFeedCost)} sub={`${fmtNum(totalFeedKg)} kg fed`} color={C.amber} />
            <KPI icon="🏥" label="Sick Rate" value={`${sickRate}%`} sub={`${totalSick} sick reports`} color={Number(sickRate) > 10 ? C.red : C.accent} />
            <KPI icon="🐖" label="Average Litter" value={avgLitter} sub={`${farrowed.length} farrowings`} color={C.blue} />
            <KPI icon="👷" label="Workers" value={approvedWorkers.length} sub="Approved accounts" color={C.muted} />
            <KPI icon="📋" label="Daily Logs" value={logs.length} sub="Total entries" color={C.text} />
          </div>
          <div style={chartGridStyle}>
            <ChartCard title="📈 Six-Month Profit Trend">
              <MiniBars
                values={monthly.map(item => item.income - item.expense)}
                labels={months.map(item => item.label)}
                prefix="RWF "
              />
            </ChartCard>
            <ChartCard title="🐷 Herd by Stage">
              <MiniBars values={stageCounts.map(item => item.count)} labels={stageCounts.map(item => item.stage)} suffix=" pigs" color={C.blue} />
            </ChartCard>
            <ChartCard title="🧬 Herd by Breed">
              <MiniBars values={breedCounts.map(([, count]) => count)} labels={breedCounts.map(([breed]) => breed)} suffix=" pigs" color="#7c3aed" />
            </ChartCard>
          </div>
          <AIPrediction
            {...predictionData}
            topic={`Big data farm analysis Rwanda. Herd=${active.length} active, profit=${fmtRWF(profit)}, herd_value=${fmtRWF(herdValue)}, sick_rate=${sickRate}%, avg_litter=${avgLitter}, feed_cost=${fmtRWF(totalFeedCost)}, workers=${approvedWorkers.length}. Give: 1) top 3 strengths, 2) top 3 weaknesses, 3) biggest opportunity to increase profit, 4) biggest risk to manage, 5) one action to do this week.`}
            label="🤖 AI Farm Intelligence Report"
            icon="🧠"
          />
        </>
      )}

      {tab === 'herd' && (
        <PigPerformance {...props} pigs={pigs} feeds={feeds} sales={sales} logs={logs} expenses={expenses} incomes={incomes} reproductions={reproductions} />
      )}
      {tab === 'finance' && (
        <>
          <ProfitInsight {...props} pigs={pigs} feeds={feeds} sales={sales} logs={logs} expenses={expenses} incomes={incomes} reproductions={reproductions} stock={stock} capital={capital} />
          <AIPrediction
            {...predictionData}
            topic={`Rwanda farm financial analysis. Income and expenses are calculated from the current farm records; net profit is ${fmtRWF(profit)}, feed spend is ${fmtRWF(totalFeedCost)}. Give: 1) financial health score out of 10, 2) biggest cost to reduce, 3) fastest way to increase income, 4) Rwanda-specific financial tips, 5) cash flow advice.`}
            label="🤖 AI Financial Intelligence"
            icon="💰"
          />
        </>
      )}
      {tab === 'feed' && (
        <>
          <FeedEfficiency {...props} pigs={pigs} feeds={feeds} sales={sales} logs={logs} expenses={expenses} incomes={incomes} />
          <AIPrediction
            {...predictionData}
            topic={`Rwanda pig feed efficiency analysis. Total_feed=${fmtNum(totalFeedKg)}kg, feed_cost=${fmtRWF(totalFeedCost)}, cost_per_kg=RWF ${totalFeedKg ? Math.round(totalFeedCost / totalFeedKg) : 0}, active_pigs=${active.length}. Give: 1) feed efficiency score, 2) ideal feed-to-weight ratio for Rwanda breeds, 3) cheapest local feed sources in Rwanda, 4) feeding schedule optimization, 5) how to reduce feed costs by 20%.`}
            label="🤖 AI Feed Intelligence"
            icon="🌾"
          />
        </>
      )}

      {tab === 'health' && (
        <>
          <div style={gridStyle}>
            <KPI icon="🏥" label="Sick Events" value={totalSick} sub={`${logs.filter(item => Number(item.sick) > 0).length} days with sickness`} color={totalSick ? C.red : C.accent} />
            <KPI icon="💀" label="Deaths" value={totalDeaths} sub={`${pigs.length ? (totalDeaths / pigs.length * 100).toFixed(1) : '0.0'}% mortality`} color={totalDeaths ? C.red : C.accent} />
            <KPI icon="📊" label="Sick Rate" value={`${sickRate}%`} sub="Of active herd" color={Number(sickRate) > 10 ? C.red : C.amber} />
            <KPI icon="📋" label="Log Days" value={logs.length} sub="Health records" color={C.blue} />
          </div>
          <div style={chartGridStyle}>
            <ChartCard title="🗓️ Monthly Sick Events">
              <MiniBars
                values={months.map(({ key }) => logs.filter(item => (item.date || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.sick) || 0), 0))}
                labels={months.map(item => item.label)}
                color={C.red}
                suffix=" events"
              />
            </ChartCard>
            <ChartCard title="⚠️ High-Risk Pigs">
              {active.filter(pig => Number(pig.weight) < 20 || pig.stage === 'Piglet').length === 0
                ? <div style={{ color: C.accent, fontSize: 13 }}>✅ No high-risk pigs identified</div>
                : active.filter(pig => Number(pig.weight) < 20 || pig.stage === 'Piglet').map(pig => (
                  <div key={pig.id} style={{ ...S.row, flexWrap: 'wrap', gap: 6 }}>
                    <span style={{ color: C.text, fontWeight: 700 }}>{pig.tag || 'Pig'} — {pig.stage}</span>
                    <span style={{ color: C.amber }}>{pig.weight || 0}kg · Monitor closely</span>
                  </div>
                ))}
            </ChartCard>
          </div>
          <AIPrediction
            {...predictionData}
            topic={`Rwanda pig health analytics. Sick_events=${totalSick}, deaths=${totalDeaths}, sick_rate=${sickRate}%, active=${active.length}. Give: 1) disease risk assessment for Rwanda climate, 2) top 3 diseases to watch for, 3) prevention protocol, 4) when to call a vet, 5) health score out of 10.`}
            label="🤖 AI Health Intelligence"
            icon="🏥"
          />
        </>
      )}

      {tab === 'breed' && (
        <>
          <div style={gridStyle}>
            <KPI icon="🐖" label="Total Matings" value={reproductions.length} color={C.blue} />
            <KPI icon="🤰" label="Pregnant Now" value={pregnant.length} color={C.pink} />
            <KPI icon="🐣" label="Farrowings" value={farrowed.length} color={C.accent} />
            <KPI icon="🐷" label="Total Piglets" value={totalPiglets} sub="From all litters" color="#7c3aed" />
            <KPI icon="📊" label="Average Litter" value={avgLitter} sub="Piglets per farrowing" color={C.amber} />
            <KPI icon="✅" label="Farrowing Rate" value={`${reproductions.length ? (farrowed.length / reproductions.length * 100).toFixed(1) : '0.0'}%`} color={C.accent} />
          </div>
          <div style={chartGridStyle}>
            <ChartCard title="🐣 Monthly Piglet Production">
              <MiniBars
                values={months.map(({ key }) => reproductions.filter(item => (item.farrowDate || '').startsWith(key)).reduce((sum, item) => sum + (Number(item.piglets) || 0), 0))}
                labels={months.map(item => item.label)}
                color={C.pink}
                suffix=" piglets"
              />
            </ChartCard>
            <ChartCard title="🏆 Best Performing Sows">
              <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
                <table style={{ width: '100%', minWidth: 380, borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr>{['Sow Tag', 'Litters', 'Piglets', 'Avg/Litter'].map(label => (
                      <th key={label} style={{ padding: '7px 8px', textAlign: 'left', color: C.muted, borderBottom: `1px solid ${C.border}` }}>{label}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {Object.entries(farrowed.reduce((rows, item) => {
                      const id = item.sowId || item.sowTag || 'Unknown';
                      if (!rows[id]) rows[id] = { tag: item.sowTag || id, litters: 0, piglets: 0 };
                      rows[id].litters += 1;
                      rows[id].piglets += Number(item.piglets) || 0;
                      return rows;
                    }, {})).sort((a, b) => b[1].piglets - a[1].piglets).slice(0, 8).map(([id, sow]) => (
                      <tr key={id}>
                        <td style={{ padding: '7px 8px', color: C.text, fontWeight: 700 }}>{sow.tag}</td>
                        <td style={{ padding: '7px 8px', color: C.muted }}>{sow.litters}</td>
                        <td style={{ padding: '7px 8px', color: C.accent, fontWeight: 700 }}>{sow.piglets}</td>
                        <td style={{ padding: '7px 8px', color: C.muted }}>{(sow.piglets / sow.litters).toFixed(1)}</td>
                      </tr>
                    ))}
                    {farrowed.length === 0 && <tr><td colSpan="4" style={{ padding: 8, color: C.faint }}>No farrowings recorded yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          </div>
          <AIPrediction
            {...predictionData}
            topic={`Rwanda pig breeding analytics. Total_matings=${reproductions.length}, farrowed=${farrowed.length}, avg_litter=${avgLitter}, total_piglets=${totalPiglets}, pregnant_now=${pregnant.length}. Give: 1) breeding performance score, 2) how to improve litter size for Rwanda breeds, 3) optimal breeding schedule, 4) genetic improvement tips, 5) best boar-to-sow ratio.`}
            label="🤖 AI Breeding Intelligence"
            icon="🐖"
          />
        </>
      )}
    </div>
  );
}
