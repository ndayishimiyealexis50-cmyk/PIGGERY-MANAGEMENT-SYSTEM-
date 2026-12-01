import { fsSet, jbinAppend } from '../lib/firestore';
import React, { useState } from 'react';
import { C, S } from '../utils/constants';
import { isAdminUser, uid } from '../utils/helpers';
import { safeSubmit, showMessage } from '../utils/safeSubmit';
import AIPrediction from './AIPrediction';
import PDFBtn from './PDFBtn';

export default function DLogs({ logs, setLogs, pigs, feeds, sales, expenses, incomes, allData, user }) {
  const isAdmin = isAdminUser(user);
  const [form, setForm] = useState(() => ({
    date: new Date().toISOString().slice(0, 10),
    checked: String(pigs.filter(p => p.status === 'active').length),
    sick: '0',
    deaths: '0',
    births: '0',
    water: false,
    cleaned: false,
    notes: '',
  }));
  const [saving, setSaving] = useState(false);

  async function submitLog(event) {
    event.preventDefault();
    if (!form.date || ['checked', 'sick', 'deaths', 'births'].some(key => !Number.isFinite(Number(form[key])) || Number(form[key]) < 0)) {
      showMessage('Enter a valid date and non-negative pig counts.', 'error');
      return;
    }
    const record = {
      ...form,
      id: uid(),
      checked: Number(form.checked) || 0,
      sick: Number(form.sick) || 0,
      deaths: Number(form.deaths) || 0,
      births: Number(form.births) || 0,
      worker: user?.name || user?.email || 'Farm worker',
      workerId: user?.uid || user?.id || '',
      approved: isAdmin,
    };
    const updated = [...logs, record];
    const result = await safeSubmit(
      () => fsSet('logs', updated, { throwOnError: true }),
      {
        requestKey: `daily-log:${JSON.stringify({ ...form, workerId: record.workerId })}`,
        onSavingChange: setSaving,
        successText: isAdmin ? 'Saved' : 'Request sent',
      },
    );
    if (!result.ok) return;
    setLogs(updated);
    setForm({
      date: new Date().toISOString().slice(0, 10),
      checked: String(pigs.filter(p => p.status === 'active').length),
      sick: '0',
      deaths: '0',
      births: '0',
      water: false,
      cleaned: false,
      notes: '',
    });
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <div style={S.h1}>Daily Farm Logs</div>
          <div style={S.sub}>{logs.length} reports</div>
        </div>
        <PDFBtn label="Health PDF" type="health" getData={() => allData} icon="📋" color="#374151" />
      </div>

      <form onSubmit={submitLog} style={{ ...S.card, marginBottom: 14 }}>
        <div style={{ fontWeight: 700, marginBottom: 10 }}>Submit Daily Report</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8 }}>
          {[
            ['date', 'Date', 'date'],
            ['checked', 'Pigs checked', 'number'],
            ['sick', 'Sick pigs', 'number'],
            ['deaths', 'Deaths', 'number'],
            ['births', 'Births', 'number'],
          ].map(([key, label, type]) => (
            <label key={key} style={{ ...S.lbl, minWidth: 0 }}>
              {label}
              <input
                type={type}
                min={type === 'number' ? 0 : undefined}
                value={form[key]}
                onChange={event => setForm(current => ({ ...current, [key]: event.target.value }))}
                style={{ ...S.inp, marginTop: 4 }}
                required
              />
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, margin: '10px 0' }}>
          {[['water', 'Water checked'], ['cleaned', 'Pens cleaned']].map(([key, label]) => (
            <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: C.text }}>
              <input type="checkbox" checked={form[key]} onChange={event => setForm(current => ({ ...current, [key]: event.target.checked }))} />
              {label}
            </label>
          ))}
        </div>
        <textarea
          value={form.notes}
          onChange={event => setForm(current => ({ ...current, notes: event.target.value }))}
          placeholder="Notes (optional)"
          style={{ ...S.inp, minHeight: 72, resize: 'vertical', marginBottom: 9 }}
        />
        <button type="submit" disabled={saving} style={{ ...S.btn(C.accent), width: '100%' }}>
          {saving ? 'Saving...' : 'Submit Daily Report'}
        </button>
      </form>

      {logs.length === 0 && <div style={{ ...S.card, color: C.faint, fontSize: 13 }}>No logs yet.</div>}

      {logs.slice().reverse().map((log, i) => (
        <div key={i} style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 9 }}>
            <div style={{ fontWeight: 700 }}>{log.worker}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11, color: C.faint }}>{log.date}</span>
              {!isAdmin && (
                <span style={{ fontSize: 10, color: log.rejected ? C.red : log.approved ? C.accent : C.amber, fontWeight: 700 }}>
                  {log.rejected ? '❌ Rejected' : log.approved ? '✅ Approved' : '⏳ Pending'}
                </span>
              )}
              {isAdmin && (
                <button
                  onClick={() => {
                    if (window.confirm('Delete this log?')) {
                      const u = logs.filter(l => l.id !== log.id);
                      setLogs(u);
                      jbinAppend('logs', u);
                    }
                  }}
                  style={{ fontSize: 10, padding: '2px 8px', borderRadius: 5, border: '1px solid rgba(239,68,68,.3)', background: 'transparent', color: C.red, cursor: 'pointer', fontFamily: 'inherit' }}
                >🗑️</button>
              )}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7, marginBottom: 7 }}>
            {[['Checked', log.checked], ['Sick', log.sick], ['Deaths', log.deaths], ['Births', log.births], ['Water', log.water ? '✓' : '✗'], ['Cleaned', log.cleaned ? '✓' : '✗']].map(([l, v]) => (
              <div key={l} style={{ background: C.elevated, borderRadius: 5, padding: '5px 9px' }}>
                <div style={{ fontSize: 9, color: C.faint }}>{l}</div>
                <div style={{ color: (l === 'Sick' || l === 'Deaths') && v > 0 ? C.red : C.text, marginTop: 2, fontSize: 12 }}>{v}</div>
              </div>
            ))}
          </div>
          {log.notes && (
            <div style={{ padding: '7px 11px', background: C.elevated, borderRadius: 6, fontSize: 12, color: C.muted, fontStyle: 'italic' }}>"{log.notes}"</div>
          )}
        </div>
      ))}

      {logs.length > 0 && (
        <>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.accent, margin: '6px 0 12px' }}>✦ AI Health Analysis</div>
          <AIPrediction pigs={pigs} feeds={feeds} sales={sales} logs={logs} expenses={expenses} incomes={incomes} topic="Disease pattern analysis, mortality risk, vaccination schedule, biosecurity improvements." label="Daily Health Insight" icon="📋" />
        </>
      )}
    </div>
  );
}
