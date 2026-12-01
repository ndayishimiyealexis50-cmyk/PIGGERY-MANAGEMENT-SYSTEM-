import KPI from './KPI';
import { C } from '../utils/constants';
import { calcPnL, fmtRWF } from '../utils/helpers';

export default function KPIDashboard({
  pigs = [],
  feeds = [],
  sales = [],
  logs = [],
  expenses = [],
  incomes = [],
  capital = { initial: 0, transactions: [] },
}) {
  const activePigs = pigs.filter(pig => pig.status === 'active');
  const { totalInc, totalExp, profit } = calcPnL(capital || { initial: 0, transactions: [] }, feeds, sales, expenses, incomes);
  const feedCost = feeds.reduce((total, feed) => total + (Number(feed.cost) || 0), 0);
  const deaths = logs.reduce((total, log) => total + (Number(log.deaths) || 0), 0);
  const mortality = pigs.length ? (deaths / pigs.length * 100).toFixed(1) : '0.0';

  const metrics = [
    { icon: '💚', label: 'Total Income', value: fmtRWF(totalInc), color: '#10b981' },
    { icon: '📤', label: 'Total Expenses', value: fmtRWF(totalExp), color: C.red },
    { icon: profit >= 0 ? '✅' : '⚠️', label: 'Net Profit', value: fmtRWF(profit), color: profit >= 0 ? C.accent : C.red },
    { icon: '🐷', label: 'Active Pigs', value: activePigs.length, color: C.accent },
    { icon: '🌾', label: 'Feed Cost', value: fmtRWF(feedCost), color: C.amber },
    { icon: '🏥', label: 'Mortality', value: `${mortality}%`, sub: `${deaths} deaths recorded`, color: deaths ? C.red : C.accent },
    { icon: '💵', label: 'Sales Count', value: sales.length, color: C.blue },
  ];

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: 960, minWidth: 0, margin: '0 auto', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 22, fontWeight: 800, color: C.text, letterSpacing: -0.4 }}>📈 Farm KPIs</div>
        <div style={{ fontSize: 12, color: C.faint, marginTop: 2 }}>Key financial, herd, feed, and sales metrics</div>
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
        gap: 12,
        minWidth: 0,
      }}>
        {metrics.map(metric => (
          <KPI key={metric.label} {...metric} />
        ))}
      </div>
    </div>
  );
}
