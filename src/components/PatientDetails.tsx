import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, CheckSquare, Square, Clock, Activity, Syringe, Stethoscope, Pencil, X, Check, Bell, Wifi, WifiOff } from 'lucide-react';
import { Patient, Unit, Note, Task, Medication } from '../types';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

interface PatientDetailsProps {
  patient: Patient;
  onBack: () => void;
  onSave: (updatedPatient: Patient) => void;
  units: Unit[];
  initialScrollTarget?: string | null;
}

const calculateAge = (dob: string) => {
  if (!dob) return 0;
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const getStatusHeaderColor = (status: Patient['status']) => {
  switch (status) {
    case 'Stable': return 'bg-emerald-600';
    case 'Unstable': return 'bg-amber-600';
    case 'Critical': return 'bg-red-600';
    case 'Deceased': return 'bg-slate-700';
    default: return 'bg-gray-600';
  }
};

const formatDate = (isoString: string) => {
  const d = new Date(isoString);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};

const getDaysSinceAdmission = (ad?: string) => {
  if (!ad) return null;
  const admissionDate = new Date(ad);
  if (isNaN(admissionDate.getTime())) return null;
  
  const today = new Date();
  const adStart = Date.UTC(admissionDate.getFullYear(), admissionDate.getMonth(), admissionDate.getDate());
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  
  const diffMs = todayStart - adStart;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  return diffDays >= 0 ? diffDays : 0;
};

export const PatientDetails: React.FC<PatientDetailsProps> = ({ patient, onBack, onSave, units, initialScrollTarget }) => {
  const [formData, setFormData] = useState<Patient>({ ...patient });
  const isOnline = useNetworkStatus();

  // Input states
  const [newNote, setNewNote] = useState('');
  const [newTask, setNewTask] = useState('');
  const [newTaskAlarm, setNewTaskAlarm] = useState('');
  const [newMedication, setNewMedication] = useState('');
  
  // Edit states
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskText, setEditTaskText] = useState('');
  const [editTaskAlarm, setEditTaskAlarm] = useState('');
  const [editingMedicationId, setEditingMedicationId] = useState<string | null>(null);
  const [editMedicationText, setEditMedicationText] = useState('');

  const updateFormData = (updater: (prev: Patient) => Patient) => {
    setFormData(prev => updater(prev));
  };

  // Robust Auto-Save to avoid infinite loops and stale closures
  const onSaveRef = React.useRef(onSave);
  // Keep the latest onSave callback available without re-triggering the effect
  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    // Only execute if it's an actual change driven by the user
    const timer = setTimeout(() => {
      try {
        onSaveRef.current(formData);
      } catch (e) {
        console.error('AutoSave failed:', e);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [formData]);

  useEffect(() => {
    if (initialScrollTarget) {
      setTimeout(() => {
        const el = document.getElementById(initialScrollTarget);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150); // slight delay to ensure render is complete
    }
  }, [initialScrollTarget]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    updateFormData(prev => {
      const next = { ...prev, [name]: value };
      if (name === 'dob') next.age = calculateAge(value);
      return next;
    });
  };

  // --- Actions ---
  const handleAddNote = () => {
    if (!newNote.trim()) return;
    const note: Note = {
      id: `n_${Date.now()}`,
      text: newNote,
      timestamp: new Date().toISOString()
    };
    updateFormData(prev => ({ ...prev, notes: [note, ...prev.notes] }));
    setNewNote('');
  };

  const handleDeleteNote = (noteId: string) => {
    updateFormData(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== noteId) }));
  };

  const startEditNote = (note: Note) => {
    setEditingNoteId(note.id);
    setEditNoteText(note.text);
  };

  const saveEditNote = (noteId: string) => {
    if (!editNoteText.trim()) return;
    updateFormData(prev => ({
      ...prev,
      notes: prev.notes.map(n => n.id === noteId ? { ...n, text: editNoteText } : n)
    }));
    setEditingNoteId(null);
  };

  const handleAddTask = () => {
    if (!newTask.trim()) return;
    const task: Task = {
      id: `t_${Date.now()}`,
      text: newTask,
      timestamp: new Date().toISOString(),
      completed: false,
      ...(newTaskAlarm ? { alarmTime: new Date(newTaskAlarm).toISOString() } : {})
    };
    updateFormData(prev => ({ ...prev, tasks: [task, ...prev.tasks] }));
    setNewTask('');
    setNewTaskAlarm('');
  };

  const handleToggleTask = (taskId: string) => {
    updateFormData(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t)
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    updateFormData(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== taskId) }));
  };

  const startEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditTaskText(task.text);
    setEditTaskAlarm(task.alarmTime ? new Date(task.alarmTime).toISOString().slice(0, 16) : '');
  };

  const saveEditTask = (taskId: string) => {
    if (!editTaskText.trim()) return;
    updateFormData(prev => ({
      ...prev,
      tasks: prev.tasks.map(t => t.id === taskId ? { 
        ...t, 
        text: editTaskText,
        alarmTime: editTaskAlarm ? new Date(editTaskAlarm).toISOString() : undefined 
      } : t)
    }));
    setEditingTaskId(null);
  };

  const handleAddMedication = () => {
    if (!newMedication.trim()) return;
    const med = {
      id: `m_${Date.now()}`,
      name: newMedication
    };
    updateFormData(prev => ({
      ...prev,
      medications: [med, ...(prev.medications || [])]
    }));
    setNewMedication('');
  };

  const handleDeleteMedication = (medId: string) => {
    updateFormData(prev => ({
      ...prev,
      medications: prev.medications ? prev.medications.filter(m => m.id !== medId) : []
    }));
  };

  const startEditMedication = (med: Medication) => {
    setEditingMedicationId(med.id);
    setEditMedicationText(med.name);
  };

  const saveEditMedication = (medId: string) => {
    if (!editMedicationText.trim()) return;
    updateFormData(prev => ({
      ...prev,
      medications: prev.medications ? prev.medications.map(m => m.id === medId ? { ...m, name: editMedicationText } : m) : []
    }));
    setEditingMedicationId(null);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      
      {/* 1. Persistent / Sticky Header */}
      <header className={`sticky top-0 z-40 shadow-md transition-colors duration-300 ${getStatusHeaderColor(formData.status)}`}>
        <div className="flex items-center justify-between px-2 py-3 md:px-4 text-white">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                onSaveRef.current(formData);
                onBack();
              }}
              className="p-2 hover:bg-black/10 rounded-full transition-colors"
              aria-label="Go back to Dashboard"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div className="flex flex-col">
              <h2 className="font-bold text-lg md:text-xl leading-tight">{formData.name}</h2>
              <div className="flex items-center gap-2 text-white/90 text-xs font-medium">
                <span className="font-mono bg-black/20 px-1.5 py-0.5 rounded">{formData.mrn}</span>
                <span className="bg-white/20 px-1.5 py-0.5 rounded shadow-sm">{formData.codeStatus}</span>
                <span className="uppercase font-bold tracking-wider">{formData.status}</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {isOnline ? (
              <span className="flex text-white font-bold tracking-wide items-center gap-1.5 whitespace-nowrap bg-black/10 px-3 py-1.5 rounded-full text-xs">
                <Wifi className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="flex text-rose-100 font-bold tracking-wide items-center gap-1.5 whitespace-nowrap bg-rose-900/40 px-3 py-1.5 rounded-full text-xs">
                <WifiOff className="w-3.5 h-3.5" /> Offline
              </span>
            )}
            {/* Subtle auto-save indicator */}
            <div className="hidden sm:flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-full text-xs font-semibold text-white/90">
              <Check className="w-3.5 h-3.5" />
              Auto-saving
            </div>
          </div>
        </div>
      </header>

      {/* Scrollable Body Container */}
      <main className="flex-1 overflow-y-auto w-full custom-scrollbar">
        <div className="max-w-3xl mx-auto p-4 md:p-6 pb-24 space-y-8">
          
          {/* Section A: Patient Information */}
          <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-1">
              <Activity className="text-indigo-500 w-5 h-5" /> Edit Information
            </h2>
            
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
              <h3 className="text-lg font-bold text-slate-800 border-b pb-2">Core Demographics</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unit</label>
                  <select 
                    name="unitId" 
                    value={formData.unitId || ''} 
                    onChange={handleChange} 
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  >
                    {units.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Name</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Enter patient name..." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Bed Number</label>
                  <input type="text" name="bedNumber" value={formData.bedNumber || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Enter bed number (e.g. 104A)..." />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Date of Birth</label>
                  <input type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Age (Auto)</label>
                  <input type="number" readOnly value={formData.age} className="w-full p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm font-bold text-slate-600 outline-none cursor-not-allowed" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Medical Record Number (MRN)</label>
                  <input type="text" name="mrn" value={formData.mrn} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Enter MRN..." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Admission Date</label>
                    {formData.admissionDate && (
                      <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-tight">
                        Day {getDaysSinceAdmission(formData.admissionDate)}
                      </span>
                    )}
                  </div>
                  <input type="date" name="admissionDate" value={formData.admissionDate || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Attending Physician</label>
                  <input type="text" name="physician" value={formData.physician} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Dr. XYZ" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Consultants</label>
                  <input type="text" name="consultants" value={formData.consultants || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Dr. ABC, Dr. DEF" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nurse</label>
                  <input type="text" name="nurse" value={formData.nurse || ''} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Nurse name..." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Primary Diagnosis</label>
                  <textarea name="diagnosis" value={formData.diagnosis} onChange={handleChange} rows={2} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none" placeholder="Enter diagnosis..." />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Medical/Surgical History</label>
                  <textarea name="history" value={formData.history || ''} onChange={handleChange} rows={3} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-y" placeholder="Enter medical and surgical history..." />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
              <h3 className="text-lg font-bold text-slate-800 border-b pb-2">Clinical Status</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Code Status</label>
                  <select name="codeStatus" value={formData.codeStatus} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="Full Code">Full Code</option>
                    <option value="DNI">DNI</option>
                    <option value="DNR">DNR</option>
                    <option value="DNI/DNR">DNI/DNR</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Oxygenation</label>
                  <select name="oxygenationStatus" value={formData.oxygenationStatus} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="Room Air">Room Air</option>
                    <option value="Oxygenated">Oxygenated</option>
                    <option value="Intubated">Intubated</option>
                    <option value="Tracheostomy">Tracheostomy</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Patient Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="Stable">Stable</option>
                    <option value="Unstable">Unstable</option>
                    <option value="Critical">Critical</option>
                    <option value="Deceased">Deceased</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 border-dashed my-8" />

          {/* Section: Medications */}
          <section className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-1">
              <Syringe className="text-emerald-500 w-5 h-5" /> Medications
            </h3>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4 flex gap-2 sm:gap-3 items-center">
              <input 
                type="text"
                value={newMedication}
                onChange={(e) => setNewMedication(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddMedication()}
                placeholder="Add active medication..."
                className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-medium"
              />
              <button 
                onClick={handleAddMedication}
                disabled={!newMedication.trim()}
                className="bg-emerald-600 text-white p-2.5 rounded-lg shadow-md hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                aria-label="Add Medication"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {(!formData.medications || formData.medications.length === 0) ? (
                <p className="text-center text-slate-500 text-sm py-6 font-medium">No active medications.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {formData.medications.map((med) => (
                    <li key={med.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 transition-colors group hover:bg-slate-50">
                      
                      <div className="flex-1 flex flex-col min-w-0 w-full">
                        {editingMedicationId === med.id ? (
                          <div className="flex items-center gap-2 mb-1 w-full">
                            <input 
                              type="text" 
                              value={editMedicationText}
                              onChange={(e) => setEditMedicationText(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEditMedication(med.id)}
                              className="flex-1 p-1.5 text-sm font-semibold border-b-2 border-emerald-500 outline-none bg-emerald-50/50 text-slate-800 rounded-t-sm"
                              autoFocus
                            />
                            <button onClick={() => saveEditMedication(med.id)} className="text-emerald-600 hover:text-emerald-800 p-1.5 hover:bg-emerald-50 rounded-lg shrink-0">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => setEditingMedicationId(null)} className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg shrink-0">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full shrink-0" />
                            <span className="text-sm font-semibold break-words pr-2 text-slate-800">
                              {med.name}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      {editingMedicationId !== med.id && (
                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                          <button 
                            onClick={() => startEditMedication(med)}
                            className="text-slate-400 hover:text-emerald-600 p-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
                            aria-label="Edit medication"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteMedication(med.id)}
                            className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                            aria-label="Delete medication"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <hr className="border-slate-200 border-dashed my-8" />

          {/* Section B: Clinical Notes */}
          <section className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-1">
              <Stethoscope className="text-indigo-500 w-5 h-5" /> Clinical Notes
            </h3>
            
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
              <div className="flex flex-col gap-3">
                <textarea 
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Type a new clinical note here..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm min-h-[80px] outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-y"
                />
                <div className="flex justify-end">
                  <button 
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <Plus className="w-4 h-4" /> Add Note
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {formData.notes.length === 0 ? (
                <p className="text-center text-slate-500 text-sm py-4 font-medium bg-white rounded-xl border border-dashed border-slate-200">No clinical notes recorded yet.</p>
              ) : (
                formData.notes.map(note => (
                  <article key={note.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:border-slate-300 transition-colors group">
                    <div className="flex justify-between items-start gap-4">
                      {editingNoteId === note.id ? (
                        <div className="flex-1 space-y-3">
                          <textarea 
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            className="w-full p-3 bg-indigo-50/50 border border-indigo-200 rounded-xl text-sm min-h-[80px] outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-y text-slate-800"
                            autoFocus
                          />
                          <div className="flex items-center gap-2 justify-end">
                            <button onClick={() => setEditingNoteId(null)} className="flex items-center gap-1.5 p-2 px-3 text-slate-600 font-semibold text-sm hover:bg-slate-100 rounded-lg transition-colors">
                              <X className="w-4 h-4" /> Cancel
                            </button>
                            <button onClick={() => saveEditNote(note.id)} className="flex items-center gap-1.5 p-2 px-3 text-white font-semibold text-sm bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors">
                              <Check className="w-4 h-4" /> Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 space-y-2">
                          <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">{note.text}</p>
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                            <Clock className="w-3.5 h-3.5" />
                            Created: {formatDate(note.timestamp)}
                          </div>
                        </div>
                      )}
                      
                      {editingNoteId !== note.id && (
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => startEditNote(note)}
                            className="text-slate-400 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                            aria-label="Edit note"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteNote(note.id)}
                            className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                            aria-label="Delete note"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <hr className="border-slate-200 border-dashed my-8" />

          {/* Section C: Task Management */}
          <section id="tasks-section" className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 px-1">
              <CheckSquare className="text-indigo-500 w-5 h-5" /> Task Management
            </h3>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4 flex flex-col sm:flex-row gap-2 sm:gap-3 items-center">
              <input 
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                placeholder="Add a new task..."
                className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium w-full"
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="datetime-local"
                  value={newTaskAlarm}
                  onChange={(e) => setNewTaskAlarm(e.target.value)}
                  className="flex-1 sm:flex-none p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-slate-600 font-medium cursor-pointer"
                  title="Set Reminder/Alarm"
                />
                <button 
                  onClick={handleAddTask}
                  disabled={!newTask.trim()}
                  className="bg-indigo-600 text-white p-2.5 rounded-lg shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
                  aria-label="Add Task"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              {formData.tasks.length === 0 ? (
                <p className="text-center text-slate-500 text-sm py-6 font-medium">No tasks assigned.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {[...formData.tasks].sort((a, b) => Number(a.completed) - Number(b.completed) || new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).map(task => (
                    <li key={task.id} className={`flex items-start gap-3 p-4 transition-colors group hover:bg-slate-50 ${task.completed ? 'bg-slate-50/50 opacity-75' : ''}`}>
                      <button 
                        onClick={() => handleToggleTask(task.id)}
                        className="mt-0.5 text-slate-400 hover:text-indigo-600 transition-colors shrink-0"
                      >
                        {task.completed ? <CheckSquare className="w-5 h-5 text-emerald-500" /> : <Square className="w-5 h-5" />}
                      </button>
                      
                      <div className="flex-1 flex flex-col min-w-0">
                        {editingTaskId === task.id ? (
                          <div className="flex flex-col sm:flex-row items-center gap-2 mb-1">
                            <input 
                              type="text" 
                              value={editTaskText}
                              onChange={(e) => setEditTaskText(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEditTask(task.id)}
                              className="w-full sm:flex-1 p-1.5 text-sm font-semibold border-b-2 border-indigo-500 outline-none bg-indigo-50/50 text-slate-800 rounded-t-sm"
                              autoFocus
                            />
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <input
                                type="datetime-local"
                                value={editTaskAlarm}
                                onChange={(e) => setEditTaskAlarm(e.target.value)}
                                className="flex-1 sm:flex-none p-1 border-b-2 border-indigo-500 bg-indigo-50/50 text-slate-700 text-xs outline-none"
                              />
                              <button onClick={() => saveEditTask(task.id)} className="text-indigo-600 hover:text-indigo-800 p-1.5 hover:bg-indigo-50 rounded-lg">
                                <Check className="w-4 h-4" />
                              </button>
                              <button onClick={() => setEditingTaskId(null)} className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <span className={`text-sm font-semibold break-words pr-2 ${task.completed ? 'text-slate-500 line-through' : 'text-slate-800'}`}>
                            {task.text}
                          </span>
                        )}
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1 flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Added: {formatDate(task.timestamp)}
                          </span>
                          {task.alarmTime && (
                           <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${new Date(task.alarmTime) < new Date() && !task.completed ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'}`}>
                             <Bell className="w-3 h-3" />
                             {formatDate(task.alarmTime)}
                           </span>
                          )}
                        </span>
                      </div>
                      
                      {editingTaskId !== task.id && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button 
                            onClick={() => startEditTask(task)}
                            className="text-slate-400 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                            aria-label="Edit task"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteTask(task.id)}
                            className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                            aria-label="Delete task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <hr className="border-slate-200 border-dashed my-8" />

          {/* Section D: Discharge */}
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-300 flex justify-center pb-8">
            <button
              onClick={() => {
                const dischargedPatient = { ...formData, isDischarged: true };
                onSave(dischargedPatient);
                onBack();
              }}
              className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-6 py-3 rounded-xl font-bold transition-colors w-full justify-center max-w-sm sm:max-w-none"
            >
              Discharge Patient
            </button>
          </section>

        </div>
      </main>
    </div>
  );
}
