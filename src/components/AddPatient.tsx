import React, { useState } from 'react';
import { UserPlus, Save, Plus, Trash2, CheckSquare, Square, Clock, Activity, Syringe, Stethoscope, X } from 'lucide-react';
import { Patient, Unit, CodeStatus, OxygenationStatus, PatientStatus } from '../types';
import { useNotification } from '../providers/NotificationProvider';
import { useData } from '../providers/DataProvider';
import { formatDateTime } from '../utils/dateFormatter';
import { getOxygenationSelectClass, getOxygenationTextColorClass } from '../utils/colors';

interface AddPatientProps {
  onAdd: (patient: Patient) => void;
  onCancel: () => void;
  units: Unit[];
  setHasUnsavedChanges?: (isDirty: boolean) => void;
}

export const AddPatient: React.FC<AddPatientProps> = ({ onAdd, onCancel, units, setHasUnsavedChanges }) => {
  const { notifyError } = useNotification();
  const { patients } = useData();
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
  const [allergies, setAllergies] = useState('');
  const [cardNote, setCardNote] = useState('');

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

  const getLocalISOString = (date?: Date | string) => {
    const d = date ? new Date(date) : new Date();
    if (isNaN(d.getTime())) return '';
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };

  const [tasks, setTasks] = useState<{ id: string; text: string; alarmTime?: string }[]>([]);
  const [notes, setNotes] = useState<{ id: string; text: string }[]>([]);
  const [medications, setMedications] = useState<{ id: string; name: string }[]>([]);
  
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskAlarm, setNewTaskAlarm] = useState(() => getLocalISOString());
  const [newNoteText, setNewNoteText] = useState('');
  const [newMedicationText, setNewMedicationText] = useState('');

  const [editingMedicationId, setEditingMedicationId] = useState<string | null>(null);
  const [editingMedicationText, setEditingMedicationText] = useState('');

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [editingTaskAlarm, setEditingTaskAlarm] = useState('');

  const isDirty = Boolean(name || bedNumber || mrn || admissionDate || dob || physician || diagnosis || history || allergies || cardNote || consultants || nurse || tasks.length > 0 || notes.length > 0 || medications.length > 0);

  React.useEffect(() => {
    if (setHasUnsavedChanges) {
      setHasUnsavedChanges(isDirty);
    }
  }, [isDirty, setHasUnsavedChanges]);

  const handleAddTask = () => {
    if (newTaskText.trim()) {
      setTasks([...tasks, { id: Math.random().toString(36).substr(2, 9), text: newTaskText.trim(), alarmTime: newTaskAlarm ? new Date(newTaskAlarm).toISOString() : undefined }]);
      setNewTaskText('');
      setNewTaskAlarm(getLocalISOString());
    }
  };

  const handleSaveTaskEdit = (id: string) => {
    if (editingTaskText.trim()) {
      setTasks(tasks.map(t => t.id === id ? { ...t, text: editingTaskText.trim(), alarmTime: editingTaskAlarm ? new Date(editingTaskAlarm).toISOString() : undefined } : t));
    }
    setEditingTaskId(null);
  };

  const startEditTask = (id: string, text: string, alarmTime?: string) => {
    setEditingTaskId(id);
    setEditingTaskText(text);
    setEditingTaskAlarm(alarmTime ? getLocalISOString(alarmTime) : '');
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
    if (!name || !bedNumber) {
      notifyError("Please fill in the required fields: Name and Bed Number.");
      return;
    }

    const isBedOccupied = patients.some(p => p.bedNumber === bedNumber && !p.isDischarged);
    if (isBedOccupied) {
      notifyError(`Bed ${bedNumber} is already occupied by an active patient.`);
      return;
    }

    if (history.length > 50000) {
      notifyError("History text is too long (max 50,000 characters).");
      return;
    }
    if (allergies.length > 1000) {
      notifyError("Allergies text is too long (max 1000 characters).");
      return;
    }
    if (diagnosis.length > 500) {
      notifyError("Diagnosis text is too long (max 500 characters).");
      return;
    }
    if (physician.length > 200) {
      notifyError("Physician name is too long (max 200 characters).");
      return;
    }
    if (nurse.length > 200) {
      notifyError("Nurse name is too long (max 200 characters).");
      return;
    }
    if (consultants.length > 500) {
      notifyError("Consultants text is too long (max 500 characters).");
      return;
    }

    if (admissionDate && new Date(admissionDate) > new Date()) {
        notifyError("Admission Date cannot be in the future.");
        return;
    }
    if (dob && new Date(dob) > new Date()) {
        notifyError("Date of Birth cannot be in the future.");
        return;
    }

    const timestamp = formatDateTime(new Date());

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
      allergies: allergies || 'NKA',
      cardNote: cardNote || '',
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
        completed: false,
        ...(t.alarmTime ? { alarmTime: t.alarmTime } : {})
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
          aria-label="Cancel and close"
          className="p-2 sm:p-2.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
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
              <label className="text-sm font-bold text-slate-700 ml-1">MRN</label>
              <input 
                type="text"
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

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Allergies</label>
              <textarea 
                placeholder="NKA (No Known Allergies) if none"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full bg-red-50/30 border-2 border-slate-100 rounded-xl px-4 py-3 text-red-800 font-medium focus:border-red-400 focus:bg-red-50 focus:outline-none transition-all placeholder:text-red-300/50 resize-y"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <div className="flex justify-between items-center ml-1">
                <label className="text-sm font-bold text-slate-700">Note</label>
                <span className="text-[10px] text-slate-400 font-bold">{cardNote.length}/150</span>
              </div>
              <textarea 
                placeholder="Enter a brief note to be displayed directly on the patient's dashboard card (max 150 chars)..."
                value={cardNote}
                onChange={(e) => setCardNote(e.target.value.slice(0, 150))}
                className="w-full bg-amber-50/10 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-amber-400 focus:bg-amber-50/20 focus:outline-none transition-all placeholder:text-slate-300 resize-y h-20"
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
                <select 
                  value={oxygenationStatus}
                  onChange={(e) => setOxygenationStatus(e.target.value as OxygenationStatus)}
                  className={`w-full border-2 border-slate-100 rounded-xl pl-4 pr-4 py-3 font-bold focus:outline-none transition-all appearance-none cursor-pointer ${getOxygenationSelectClass(oxygenationStatus)}`}
                >
                  <option className={getOxygenationTextColorClass('Room Air')}>Room Air</option>
                  <option className={getOxygenationTextColorClass('Oxygenated')}>Oxygenated</option>
                  <option className={getOxygenationTextColorClass('Intubated')}>Intubated</option>
                  <option className={getOxygenationTextColorClass('Tracheostomy')}>Tracheostomy</option>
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
                        <div className="flex gap-1 transition-all">
                          <button 
                            type="button"
                            onClick={() => startEditMedication(med.id, med.name)}
                            className="text-slate-400 hover:text-indigo-500 p-2.5 sm:p-2 rounded-lg hover:bg-indigo-50 transition-all"
                            aria-label="Edit medication"
                          >
                            Edit
                          </button>
                          <button 
                            type="button"
                            onClick={() => handleRemoveMedication(med.id)}
                            className="text-slate-400 hover:text-rose-500 p-2.5 sm:p-2 rounded-lg hover:bg-rose-50 transition-all"
                            aria-label="Delete medication"
                          >
                            <Trash2 className="w-5 h-5 sm:w-4 sm:h-4" />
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
              
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-[2] w-full">
                  <Square className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    type="text"
                    placeholder="e.g. Check vitals at 14:00"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTask())}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
                <div className="flex-1 w-full">
                  <input 
                    type="datetime-local"
                    value={newTaskAlarm}
                    onChange={(e) => setNewTaskAlarm(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-3 text-slate-800 font-medium focus:border-indigo-500 focus:bg-white focus:outline-none transition-all min-h-[52px]"
                  />
                </div>
                <button 
                  type="button"
                  onClick={handleAddTask}
                  className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all transform active:scale-95 shrink-0"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>

              {tasks.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-2 scrollbar-thin">
                  {tasks.map((task) => (
                    <div key={task.id} className="flex flex-col p-3 bg-slate-50 border border-slate-100 rounded-xl group animate-in slide-in-from-top-2 duration-200">
                      {editingTaskId === task.id ? (
                        <div className="flex gap-2 w-full flex-col sm:flex-row">
                          <input
                            type="text"
                            value={editingTaskText}
                            onChange={(e) => setEditingTaskText(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleSaveTaskEdit(task.id))}
                            className="flex-[2] bg-white border border-slate-300 rounded px-2 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <input
                            type="datetime-local"
                            value={editingTaskAlarm}
                            onChange={(e) => setEditingTaskAlarm(e.target.value)}
                            className="flex-1 bg-white border border-slate-300 rounded px-2 py-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveTaskEdit(task.id)}
                            className="text-indigo-600 hover:text-indigo-700 px-3 py-2 text-sm font-bold bg-indigo-50 hover:bg-indigo-100 rounded"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-3">
                            <Square className="w-5 h-5 text-slate-300 shrink-0" />
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-slate-700">{task.text}</span>
                              {task.alarmTime && (
                                <span className={`text-[10px] uppercase font-black flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded border ${new Date(task.alarmTime).getTime() < Date.now() ? 'bg-red-50 text-red-600 border-red-100 shadow-sm' : 'bg-purple-50 text-purple-600 border-purple-100'}`}>
                                  <Clock className="w-3 h-3" />
                                  {formatDateTime(task.alarmTime)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-1 transition-all">
                            <button 
                              type="button"
                              onClick={() => startEditTask(task.id, task.text, task.alarmTime)}
                              className="text-slate-400 hover:text-indigo-500 p-2.5 sm:p-2 rounded-lg hover:bg-indigo-50 transition-all"
                              aria-label="Edit task"
                            >
                              Edit
                            </button>
                            <button 
                              type="button"
                              onClick={() => handleRemoveTask(task.id)}
                              className="text-slate-400 hover:text-rose-500 p-2.5 sm:p-2 rounded-lg hover:bg-rose-50 transition-all"
                              aria-label="Delete task"
                            >
                              <Trash2 className="w-5 h-5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        </div>
                      )}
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
                        className="text-slate-400 hover:text-rose-500 p-2.5 sm:p-2 rounded-lg hover:bg-rose-50 transition-all"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-5 h-5 sm:w-4 sm:h-4" />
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
