import React, { useState, useEffect } from 'react';
import { addRecord, updateRecord, deleteRecord, subscribeCollection } from '../lib/db';
import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { C, S } from '../utils/constants';
import { fmtRWF, isAdminUser, capitalTx } from '../utils/helpers';
import AIPrediction from './AIPrediction';
import PDFBtn from './PDFBtn';
import { safeSubmit } from '../utils/safeSubmit';

export default function SaleLog({ sales, setSales, pigs, feeds, logs, expenses, incomes, allData, user, capital, setCapital }) {
  useEffect(() => subscribeCollection('sales', setSales), [setSales]);

  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addForm, setAddForm] = useState({ buyer: '', weight: '', priceKg: '', date: new Date().toISOString().slice(0, 10) });
  const isAdmin = isAdminUser(user);

  const handleAdd = async () => {
    const weight = Number(addForm.weight) || 0;
    const priceKg = Number(addForm.priceKg) || 0;
    const buyer = String(addForm.buyer ?? '').trim();
    const date = String(addForm.date ?? '').trim();
    if (!buyer || !weight || !priceKg || !date || !Number.isFinite(weight) || !Number.isFinite(priceKg)) return alert('Fill all fields.');
    const total = weight * priceKg;
    if (!Number.isFinite(total)) return alert('Enter valid amounts.');
    const entry = {
      id: `sale_${Date.now()}`,
      buyer,
      weight: Number(weight) || 0,
      priceKg: Number(priceKg) || 0,
      total: Number(total) || 0,
      date,
    };
    let payload = entry;
    const result = await safeSubmit(async () => {
      if (isAdmin) {
        await addRecord('sales', entry);
      } else {
        const workerId = String(auth.currentUser?.uid || '').trim();
        if (!workerId) throw new Error('Authenticated worker UID is unavailable');
        payload = {
          workerId,
          status: 'pending',
          type: 'sale',
          buyer,
          kg: weight,
          price: priceKg,
          date,
          total,
        };
        await addDoc(collection(db, 'activities'), payload);
      }
    }, {
      requestKey: `sale:${JSON.stringify({ buyer, weight, priceKg, date })}`,
      onSavingChange: setSaving,
      successText: isAdmin ? 'Saved' : 'Request sent',
    });
    if (!result.ok) return;
    if (isAdmin) {
      setSales([...sales, entry]);
      if (capital && setCapital) capitalTx(capital, setCapital, { type: 'income', category: 'Pig Sale', amount: total, description: `Sold ${weight}kg to ${buyer}`, date });
    }
    setAddForm({ buyer: '', weight: '', priceKg: '', date: new Date().toISOString().slice(0, 10) });
    setShowForm(false);
  };

  const handleEditSave = async (s) => {
    const weight = parseFloat(editForm.weight);
    const priceKg = parseFloat(editForm.priceKg);
    const total = weight * priceKg;
    const updated = sales.map(x => x.id === s.id ? { ...x, ...editForm, weight, priceKg, total } : x);
    const result = await safeSubmit(
      () => updateRecord('sales', s.id, { ...editForm, weight, priceKg, total }),
      {
        requestKey: `sale-edit:${JSON.stringify({ id: s.id, ...editForm })}`,
        onSavingChange: setSaving,
      },
    );
    if (!result.ok) return;
    setSales(updated);
    if (capital && setCapital) capitalTx(capital, setCapital, { type: 'income', category: 'Pig Sale', amount: total, description: `Sold ${weight}kg to ${editForm.buyer}`, date: editForm.date });
    setEditId(null);
    setEditForm(null);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div>
          <div style={S.h1}>Sales Records</div>
            <div style={S.sub}>{(isAdmin ? sales : sales.filter(s => s.worker === user?.name)).length} sales · {fmtRWF((isAdmin ? sales : sales.filter(s => s.worker === user?.name)).reduce((s, l) => s + (l.total || 0), 0))}</div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {(
            <button onClick={() => setShowForm(true)} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 6, border: 'none', background: C.accent, color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>+ Add Sale</button>
          )}
          {isAdmin && <PDFBtn label="Finance PDF" type="finance" getData={() => allData} icon="🧾" color="#374151" />}
        </div>
      </div>

      {showForm && (
        <div style={{ background: C.card, border: '1px solid ' + C.border, borderRadius: 10, padding: 14, marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>New Sale</div>
          {[
            { label: 'Buyer Name', key: 'buyer', type: 'text' },
            { label: 'Weight (kg)', key: 'weight', type: 'number' },
            { label: 'Price per kg (RWF)', key: 'priceKg', type: 'number' },
            { label: 'Date', key: 'date', type: 'date' },
          ].map(f => (
            <div key={f.key} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 11, color: C.muted, marginBottom: 2 }}>{f.label}</div>
              <input
                type={f.type}
                value={addForm[f.key]}
                onChange={e => setAddForm(p => ({ ...p, [f.key]: e.target.value }))}
                style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid ' + C.border, background: C.bg, color: C.text, fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
            </div>
          ))}
          {addForm.weight && addForm.priceKg && (
            <div style={{ fontSize: 12, color: C.accent, marginBottom: 8 }}>
              Total: {fmtRWF(parseFloat(addForm.weight || 0) * parseFloat(addForm.priceKg || 0))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleAdd} style={{ flex: 1, padding: '7px 0', borderRadius: 6, border: 'none', background: C.accent, color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Save Sale</button>
            <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: '7px 0', borderRadius: 6, border: '1px solid ' + C.border, background: 'transparent', color: C.muted, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
          </div>
        </div>
      )}

      <div style={S.card}>
        {sales.length === 0 && <div style={{ color: C.faint, fontSize: 13 }}>No sales yet.</div>}
        {(isAdmin ? sales : sales.filter(s => s.worker === user?.name)).slice().reverse().map((s, i) => (
        
          <div key={s.id || i} style={{ borderBottom: '1px solid ' + C.border, paddingBottom: 8, marginBottom: 8 }}>
            {editId === s.id ? (
              <div>
                {[
                  { label: 'Buyer', key: 'buyer', type: 'text' },
                  { label: 'Weight (kg)', key: 'weight', type: 'number' },
                  { label: 'Price/kg', key: 'priceKg', type: 'number' },
                  { label: 'Date', key: 'date', type: 'date' },
                ].map(f => (
                  <div key={f.key} style={{ marginBottom: 6 }}>
                    <div style={{ fontSize: 11, color: C.muted }}>{f.label}</div>
                    <input
                      type={f.type}
                      value={editForm[f.key]}
                      onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))}
                      style={{ width: '100%', padding: '5px 7px', borderRadius: 5, border: '1px solid ' + C.border, background: C.bg, color: C.text, fontSize: 13, fontFamily: 'inherit', boxSizing: 'border-box' }}
                    />
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  <button onClick={() => handleEditSave(s)} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 5, border: 'none', background: C.accent, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>Save</button>
                  <button onClick={() => { setEditId(null); setEditForm(null); }} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 5, border: '1px solid ' + C.border, background: 'transparent', color: C.muted, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{s.buyer || 'Unknown'}</span>
                  <span style={{ color: '#10b981', fontWeight: 700 }}>{fmtRWF(s.total)}</span>
                </div>
                <div style={{ fontSize: 11, color: C.muted }}>{s.weight}kg · {fmtRWF(s.priceKg)}/kg · {s.date}</div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: 5, marginTop: 4, justifyContent: 'flex-end' }}>
                    <button onClick={() => { setEditId(s.id); setEditForm({ buyer: s.buyer || '', weight: String(s.weight || ''), priceKg: String(s.priceKg || ''), date: s.date }); }} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 5, border: '1px solid ' + C.border, background: 'transparent', color: C.muted, cursor: 'pointer', fontFamily: 'inherit' }}>✏️ Edit</button>
                    <button onClick={() => { if (window.confirm('Delete this sale record?')) { setSales(sales.filter(x => x.id !== s.id)); deleteRecord('sales', s.id).catch(e => console.error('Firestore sale delete error:', e)); } }} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 5, border: '1px solid rgba(239,68,68,.3)', background: 'transparent', color: C.red, cursor: 'pointer', fontFamily: 'inherit' }}>🗑️</button>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>

      <div style={{ fontSize: 14, fontWeight: 700, color: C.accent, margin: '6px 0 12px' }}>✦ AI Sales Strategy</div>
      <AIPrediction pigs={pigs} feeds={feeds} sales={sales} logs={logs} expenses={expenses} incomes={incomes} topic="Best sell timing, optimal weight at sale, market forecast, best buyers." label="Sales & Market Forecast" icon="🤝" />
    </div>
  );
}
