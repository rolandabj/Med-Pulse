import React, { useState } from 'react';
import { UserPlus, Save, Plus, Trash2, CheckSquare, Square, Clock, Activity, Wind, Syringe, Stethoscope, X } from 'lucide-react';
import { Patient, Unit, CodeStatus, OxygenationStatus, PatientStatus } from '../types';

interface AddPatientProps {
  onAdd: (patient: Patient) => void;
  onCancel: () => void;
  units: Unit[];
  setHasUnsavedChanges?: (isDirty: boolean) => void;
}

export const AddPatient: React.FC<AddPatientProps> = ({ onAdd, onCancel, units, setHasUnsavedChanges }) => {
  const [unitId, setUnitId] = useState(units[0]?.id || '');
  const [name, setName] = useState('');
  const [bedNumber, setBedNumber] = useState('');
  const [mrn, setMrn] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [dob, setDob] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [physician, setPhysician] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [codeStatus, setCodeStatus] = useState<CodeStatus>('Full Code');
  const [oxygenationStatus, setOxygenationStatus] = useState<OxygenationStatus>('Room Air');
  const [status, setStatus] = useState<PatientStatus>('Stable');
  
  const [consultants, setConsultants] = useState('');
  const [nurse, setNurse] = useState('');
  const [history, setHistory] = useState('');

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

  const handleDobChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDob = e.target.value;
    setDob(newDob);
    
    if (newDob) {
      const birthDate = new Date(newDob);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        calculatedAge--;
      }
      setAge(calculatedAge >= 0 ? calculatedAge : 0);
    } else {
      setAge('');
    }
  };

  const [tasks, setTasks] = useState<{ id: string; text: string }[]>([]);
  const [notes, setNotes] = useState<{ id: string; text: string }[]>([]);
  const [medications, setMedications] = useState<{ id: string; name: string }[]>([]);
  
  const [newTaskText, setNewTaskText] = useState('');
  const [newNoteText, setNewNoteText] = useState('');
  const [newMedicationText, setNewMedicationText] = useState('');

  const [editingMedicationId, setEditingMedicationId] = useState<string | null>(null);
  const [editingMedicationText, setEditingMedicationText] = useState('');

  const isDirty = Boolean(name || bedNumber || mrn || admissionDate || dob || physician || diagnosis || history || consultants || nurse || tasks.length > 0 || notes.length > 0 || medications.length > 0);

  React.useEffect(() => {
    if (setHasUnsavedChanges) {
      setHasUnsavedChanges(isDirty);
    }
  }, [isDirty, setHasUnsavedChanges]);

  const handleAddTask = () => {
    if (newTaskText.trim()) {
      setTasks([...tasks, { id: Math.random().toString(36).substr(2, 9), text: newTaskText.trim() }]);
      setNewTaskText('');
    }
  };

  const handleAddNote = () => {
    if (newNoteText.trim()) {
      setNotes([...notes, { id: Math.random().toString(36).substr(2, 9), text: newNoteText.trim() }]);
      setNewNoteText('');
    }
  };

  const handleAddMedication = () => {
    if (newMedicationText.trim()) {
      setMedications([...medications, { id: Math.random().toString(36).substr(2, 9), name: newMedicationText.trim() }]);
      setNewMedicationText('');
    }
  };

  const handleSaveMedicationEdit = (id: string) => {
    if (editingMedicationText.trim()) {
      setMedications(medications.map(m => m.id === id ? { ...m, name: editingMedicationText.trim() } : m));
    }
    setEditingMedicationId(null);
  };

  const startEditMedication = (id: string, text: string) => {
    setEditingMedicationId(id);
    setEditingMedicationText(text);
  };

  const handleRemoveTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleRemoveNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
  };

  const handleRemoveMedication = (id: string) => {
    setMedications(medications.filter(m => m.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !bedNumber) return;

    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toUpperCase();

    const newPatient: Patient = {
      id: Date.now().toString(),
      unitId,
      name,
      bedNumber,
      mrn,
      admissionDate: admissionDate || new Date().toISOString().split('T')[0],
      dob: dob || 'Not set',
      age: age === '' ? 0 : Number(age),
      physician: physician || 'Unassigned',
      consultants: consultants || 'None',
      nurse: nurse || 'Unassigned',
      diagnosis: diagnosis || 'Pending evaluation',
      history: history || 'No history provided',
      codeStatus,
      oxygenationStatus,
      status,
      medications: medications.map(m => ({
        id: m.id || Math.random().toString(36).substring(2, 9),
        name: m.name
      })),
      tasks: tasks.map(t => ({
        id: t.id || Math.random().toString(36).substr(2, 9),
        text: t.text,
        timestamp,
        completed: false
      })),
      notes: notes.map(n => ({
        id: n.id || Math.random().toString(36).substr(2, 9),
        text: n.text,
        timestamp
      })),
      isDischarged: false
    };

    onAdd(newPatient);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full pb-20">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-xl">
            <UserPlus className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-800">Add New Patient</h2>
            <p className="text-slate-500 font-medium text-sm">Register a new patient into the census</p>
          </div>
        </div>
        <button 
          onClick={onCancel}
          className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-indigo-500 mb-6 flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            Core Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Destination Unit <span className="text-rose-500">*</span></label>
              <select 
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                required
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all"
              >
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Patient Name <span className="text-rose-500">*</span></label>
              <input 
                type="text"
                required
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Bed Number <span className="text-rose-500">*</span></label>
              <input 
                type="text"
                required
                placeholder="e.g. 203B"
                value={bedNumber}
                onChange={(e) => setBedNumber(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">MRN <span className="text-rose-500">*</span></label>
              <input 
                type="text"
                required
                placeholder="e.g. MRN-12345"
                value={mrn}
                onChange={(e) => setMrn(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-slate-700 ml-1">Admission Date</label>
                {admissionDate && (
                  <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-tight">
                    Day {getDaysSinceAdmission(admissionDate)}
                  </span>
                )}
              </div>
              <input 
                type="date"
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 ml-1">DOB</label>
                <input 
                  type="date"
                  value={dob}
                  onChange={handleDobChange}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-slate-700 ml-1">Age</label>
                <input 
                  type="number"
                  placeholder="Age"
                  value={age}
                  readOnly
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-400 font-medium outline-none cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Attending Physician</label>
              <input 
                type="text"
                placeholder="e.g. Dr. Patel"
                value={physician}
                onChange={(e) => setPhysician(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Consultants</label>
              <input 
                type="text"
                placeholder="e.g. Dr. ABC, Dr. DEF"
                value={consultants}
                onChange={(e) => setConsultants(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Nurse</label>
              <input 
                type="text"
                placeholder="e.g. Nurse Jackie"
                value={nurse}
                onChange={(e) => setNurse(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Primary Diagnosis</label>
              <input 
                type="text"
                placeholder="e.g. Heart Failure"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Medical/Surgical History</label>
              <textarea 
                placeholder="Enter history..."
                value={history}
                onChange={(e) => setHistory(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300 resize-y"
              />
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-emerald-500 mb-6 flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Medical Status
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Code Status</label>
              <div className="relative">
                <Syringe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <select 
                  value={codeStatus}
                  onChange={(e) => setCodeStatus(e.target.value as CodeStatus)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all appearance-none cursor-pointer"
                >
                  <option>Full Code</option>
                  <option>DNI</option>
                  <option>DNR</option>
                  <option>DNI/DNR</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Respiratory</label>
              <div className="relative">
                <Wind className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <select 
                  value={oxygenationStatus}
                  onChange={(e) => setOxygenationStatus(e.target.value as OxygenationStatus)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all appearance-none cursor-pointer"
                >
                  <option>Room Air</option>
                  <option>Oxygenated</option>
                  <option>Intubated</option>
                  <option>Tracheostomy</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-700 ml-1">Clinical Status</label>
              <div className="relative">
                <Activity className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                <select 
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PatientStatus)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-bold focus:border-emerald-500 focus:bg-white focus:outline-none transition-all appearance-none cursor-pointer"
                >
                  <option>Stable</option>
                  <option>Unstable</option>
                  <option>Critical</option>
                  <option>Deceased</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-emerald-500 mb-6 flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            Medications
          </h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <Syringe className="w-4 h-4 text-emerald-500" />
                Active Medications
              </h4>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                {medications.length} {medications.length === 1 ? 'medication' : 'medications'}
              </span>
            </div>
            
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Syringe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                <input 
                  type="text"
                  placeholder="e.g. Aspirin 81mg"
                  value={newMedicationText}
                  onChange={(e) => setNewMedicationText(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddMedication())}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-medium focus:border-emerald-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
                />
              </div>
              <button 
                type="button"
                onClick={handleAddMedication}
                className="p-3 bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all transform active:scale-95"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>

            {medications.length > 0 && (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2 scrollbar-thin">
                {medications.map((med) => (
                  <div key={med.id} className="flex flex-col p-3 bg-slate-50 border border-slate-100 rounded-xl group animate-in slide-in-from-top-2 duration-200">
                    {editingMedicationId === med.id ? (
                      <div className="flex gap-2 w-full">
                        <input
                          type="text"
                          value={editingMedicationText}
                          onChange={(e) => setEditingMedicationText(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleSaveMedicationEdit(med.id))}
                          className="flex-1 bg-white border border-slate-300 rounded px-2 py-1 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMedicationEdit(med.id)}
                          className="text-emerald-600 hover:text-emerald-700 px-2 py-1 text-sm font-bold bg-emerald-50 hover:bg-emerald-100 rounded"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-3">
                          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full shrink-0" />
                          <span className="text-sm font-medium text-slate-700">{med.name}</span>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          <button 
                            type="button"
                            onClick={() => startEditMedication(med.id, med.name)}
                            className="text-slate-400 hover:text-indigo-500 p-1.5 rounded-lg hover:bg-indigo-50 transition-all"
                          >
                            Edit
                          </button>
                          <button 
                            type="button"
                            onClick={() => handleRemoveMedication(med.id)}
                            className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-indigo-500 mb-6 flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
            Tasks & Notes
          </h3>
          
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-indigo-500" />
                  Initial Tasks
                </h4>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
                </span>
              </div>
              
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    type="text"
                    placeholder="e.g. Check vitals at 14:00"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTask())}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
                <button 
                  type="button"
                  onClick={handleAddTask}
                  className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all transform active:scale-95"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>

              {tasks.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 scrollbar-thin">
                  {tasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl group animate-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center gap-3">
                        <Square className="w-5 h-5 text-slate-300" />
                        <span className="text-sm font-medium text-slate-700">{task.text}</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => handleRemoveTask(task.id)}
                        className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-500" />
                  Clinical Notes
                </h4>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  {notes.length} {notes.length === 1 ? 'note' : 'notes'}
                </span>
              </div>
              
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    type="text"
                    placeholder="e.g. Skin remains warm and dry..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNote())}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
                <button 
                  type="button"
                  onClick={handleAddNote}
                  className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all transform active:scale-95"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>

              {notes.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 scrollbar-thin">
                  {notes.map((note) => (
                    <div key={note.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl group animate-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full shrink-0" />
                        <span className="text-sm font-medium text-slate-700">{note.text}</span>
                      </div>
                      <button 
                        type="button"
                        onClick={() => handleRemoveNote(note.id)}
                        className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-200">
          <button 
            type="submit"
            className="flex-1 bg-indigo-600 text-white py-4 px-6 rounded-2xl shadow-xl shadow-indigo-200 font-black tracking-tight hover:bg-indigo-700 transition-all h-16 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98]"
            disabled={!name || !bedNumber}
          >
            <Save className="w-6 h-6" />
            CREATE PATIENT RECORD
          </button>
          <button 
            type="button"
            onClick={onCancel}
            className="sm:w-32 bg-slate-100 text-slate-600 py-4 px-6 rounded-2xl font-bold hover:bg-slate-200 transition-all h-16"
          >
            CANCEL
          </button>
        </div>
      </form>
    </div>
  );
};
