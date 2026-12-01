import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { Bell } from 'lucide-react';
import { db } from '../lib/firebase';

export default function NotificationBell({ user }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const uid = getAuth().currentUser?.uid;

  useEffect(() => {
    if (!user || !uid) return;
    const targets = user.role === 'admin' ? ['admin'] : [uid, 'all-workers'];
    const q = query(collection(db, 'notifications'), where('to', 'in', targets));
    return onSnapshot(q, (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setItems(list.slice(0, 30));
    }, () => {});
  }, [user, uid]);

  const unread = items.filter((i) => !i.read).length;
  const markRead = (id) => updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {});

  return (
    <div className="toolbar-notifications">
      <button
        type="button"
        className="toolbar-icon-button"
        onClick={() => setOpen(!open)}
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
      >
        <Bell size={20} />
        {unread > 0 && <span className="toolbar-notification-count">{unread}</span>}
      </button>
      {open && (
        <div className="toolbar-notification-menu">
          {items.length === 0 && <div className="toolbar-notification-empty">No notifications</div>}
          {items.map((i) => (
            <div key={i.id} onClick={() => markRead(i.id)} className={`toolbar-notification-item${i.read ? ' is-read' : ''}`}>
              <b>{i.fromName}</b> {i.action} in {i.section}{i.summary ? ': ' + i.summary : ''}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
