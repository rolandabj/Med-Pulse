import React, { useState, useEffect } from 'react';
import { Unit, Patient, Share } from '../types';
import { Trash2, Pencil, Check, X, Plus, Share2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, setDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { useData } from '../providers/DataProvider';

interface SettingsViewProps {
  units: Unit[];
  patients: Patient[];
  onAddUnit: (unit: Unit) => void;
  onUpdateUnit: (unit: Unit) => void;
  onDeleteUnit: (id: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ units, patients, onAddUnit, onUpdateUnit, onDeleteUnit }) => {
  const { user } = useData();
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editUnitName, setEditUnitName] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [unitToDelete, setUnitToDelete] = useState<Unit | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sharing state
  const [myShares, setMyShares] = useState<Share[]>([]);
  const [newShareEmail, setNewShareEmail] = useState('');
  const [shareError, setShareError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    const userId = user?.uid;
    if (!userId) return;
    const q = query(collection(db, 'shares'), where('ownerId', '==', userId));
    const unsub = onSnapshot(q, (snap) => {
      setMyShares(snap.docs.map(d => ({ id: d.id, ...d.data() } as Share)));
    }, (err) => {
      console.error(err);
    });
    return () => unsub();
  }, [user?.uid]);

  const handleShare = async () => {
    if (!user || (!user.email)) return;
    setShareError(null);
    const email = newShareEmail.trim().toLowerCase();
    if (!email) return;
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setShareError("Please enter a valid email address.");
      return;
    }
    if (email === user.email.toLowerCase()) {
      setShareError("You cannot share with yourself.");
      return;
    }
    if (myShares.some(s => s.sharedWithEmail === email)) {
      setShareError("You are already sharing with this email.");
      return;
    }

    setIsSharing(true);
    try {
      const shareId = `${user.uid}_${email}`;
      await setDoc(doc(db, 'shares', shareId), {
        ownerId: user.uid,
        ownerEmail: user.email,
        sharedWithEmail: email,
        createdAt: serverTimestamp()
      });
      setNewShareEmail('');
    } catch (err) {
      setShareError("Failed to share data. Make sure you are online and have permissions.");
      handleFirestoreError(err, OperationType.CREATE, 'shares');
    } finally {
      setIsSharing(false);
    }
  };

  const handleDeleteShare = async (shareId: string) => {
    try {
      await deleteDoc(doc(db, 'shares', shareId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'shares');
    }
  };

  const getCensus = (unitId: string) => {
    return patients.filter(p => p.unitId === unitId && !p.isDischarged).length;
  };

  const handleAddUnit = () => {
    setError(null);
    const trimmedName = newUnitName.trim();
    if (!trimmedName) return;
    if (units.some(u => u.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError("A unit with this name already exists.");
      return;
    }
    const newUnit: Unit = { id: `unit-${Date.now()}`, name: trimmedName, totalBeds: 20 };
    onAddUnit(newUnit);
    setNewUnitName('');
  };

  const handleStartEdit = (unit: Unit) => {
    setError(null);
    setEditingUnitId(unit.id);
    setEditUnitName(unit.name);
  };

  const handleSaveEdit = (unitId: string) => {
    setError(null);
    const trimmedName = editUnitName.trim();
    if (!trimmedName) return;
    
    // Check if name exists in OTHER units
    if (units.some(u => u.id !== unitId && u.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError("A unit with this name already exists.");
      return;
    }
    
    const unitToUpdate = units.find(u => u.id === unitId);
    if (unitToUpdate) {
      onUpdateUnit({ ...unitToUpdate, name: trimmedName });
    }
    setEditingUnitId(null);
  };

  const handleDeleteUnit = (unit: Unit) => {
    if (units.length <= 1) {
      alert("You must have at least one unit.");
      return;
    }
    setUnitToDelete(unit);
  };

  const confirmDelete = () => {
    if (unitToDelete) {
      onDeleteUnit(unitToDelete.id);
      setUnitToDelete(null);
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full">
      <h2 className="text-2xl font-bold tracking-tight text-slate-800 mb-6">Settings</h2>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
           <Share2 className="w-5 h-5 text-indigo-600" /> Share Data
        </h3>
        <p className="text-sm text-slate-500 mb-6">
          Grant other users access to view and manage your patients and units. They will see your data under their Workspace Selector.
        </p>

        <div className="flex gap-2 mb-6">
          <input 
            type="email" 
            placeholder="User's Email Address..." 
            value={newShareEmail}
            onChange={e => setNewShareEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleShare()}
            className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-lg px-4 py-2 text-sm font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400"
          />
          <button 
            onClick={handleShare}
            disabled={isSharing}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg shadow font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Share
          </button>
        </div>

        {shareError && (
          <div className="mb-6 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm font-medium">
            {shareError}
          </div>
        )}

        <div className="space-y-2">
          {myShares.length === 0 ? (
            <p className="text-sm text-slate-400 italic">You are not sharing your data with anyone.</p>
          ) : (
            myShares.map(share => (
              <div key={share.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50 rounded-lg">
                <span className="font-semibold text-slate-700 text-sm">{share.sharedWithEmail}</span>
                <button 
                  onClick={() => handleDeleteShare(share.id)}
                  className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-100 transition-colors"
                  aria-label="Remove access"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
           <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
           </svg>
           Audio task alarms
        </h3>
        
        <div className="mb-6 p-4 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-lg text-sm font-medium">
          <strong>How alarms work:</strong> To receive task reminders reliably on your device, please leave this application open in a browser tab (like Google Chrome). If your screen is locked but the browser tab is left open, you will receive an audio chime and an onscreen pop-up when a task is due.
        </div>

        <button 
          onClick={async () => {
            if ('Notification' in window) {
              const permission = await Notification.requestPermission();
              if (permission === 'granted') {
                alert('In-app visual alarms enabled.');
              }
            } else {
              alert('On-screen notifications not supported in this browser, but audio alarms will still work.');
            }
          }}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg shadow font-bold hover:bg-indigo-700 transition-colors"
        >
          Enable In-App Alarms
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        
        <div className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder="New Unit Name..." 
            value={newUnitName}
            onChange={e => setNewUnitName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddUnit()}
            className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-lg px-4 py-2 text-sm font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400"
          />
          <button 
            onClick={handleAddUnit}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg shadow font-bold hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm font-medium">
            {error}
          </div>
        )}

        <div className="space-y-2">
          {units.map(unit => (
            <div key={unit.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50 rounded-lg">
              {editingUnitId === unit.id ? (
                <div className="flex items-center gap-2 flex-1 mr-4">
                  <input 
                    type="text" 
                    value={editUnitName}
                    onChange={e => setEditUnitName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSaveEdit(unit.id)}
                    className="flex-1 p-1.5 text-sm font-medium border-b-2 border-indigo-500 outline-none bg-white text-slate-800 rounded-sm"
                    autoFocus
                  />
                  <button onClick={() => handleSaveEdit(unit.id)} className="text-indigo-600 hover:text-indigo-800 p-2 hover:bg-indigo-100 rounded-lg shrink-0">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditingUnitId(null)} className="text-slate-400 hover:text-slate-600 p-2 hover:bg-slate-200 rounded-lg shrink-0">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-700">{unit.name}</span>
                    <span className="text-xs font-medium text-slate-500">Census: {getCensus(unit.id)}/{unit.totalBeds}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => handleStartEdit(unit)}
                      className="text-slate-400 hover:text-indigo-600 p-2 rounded-lg hover:bg-indigo-100 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteUnit(unit)}
                      className="text-slate-400 hover:text-rose-600 p-2 rounded-lg hover:bg-rose-100 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      
      {/* Delete Confirmation Modal */}
      {unitToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Confirm Deletion</h3>
            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to permanently delete the <strong>{unitToDelete.name}</strong> unit? All patients within this unit will also be deleted. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setUnitToDelete(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
              >
                Delete Unit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
