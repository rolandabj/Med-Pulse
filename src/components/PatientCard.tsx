import React from 'react';
import { Activity, Wind, Syringe, Stethoscope } from 'lucide-react';
import { Patient } from '../types';

// Helpers for coloring and icons
const getStatusColor = (status: Patient['status']) => {
  switch (status) {
    case 'Stable': return 'bg-emerald-50 border-emerald-500 text-emerald-800';
    case 'Unstable': return 'bg-amber-50 border-amber-500 text-amber-800';
    case 'Critical': return 'bg-red-50 border-red-500 text-red-800';
    case 'Deceased': return 'bg-slate-100 border-slate-600 text-slate-800';
    default: return 'bg-gray-50 border-gray-400 text-gray-800';
  }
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

const CodeStatusBadge = ({ status }: { status: Patient['codeStatus'] }) => {
  let colorClass = 'bg-blue-100 text-blue-800 border-blue-200';
  if (status === 'DNR' || status === 'DNI/DNR' || status === 'DNI') {
    colorClass = 'bg-purple-100 text-purple-800 border-purple-200';
  }
  return (
    <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border shadow-sm ${colorClass}`}>
      {status}
    </span>
  );
};

const OxygenationBadge = ({ status }: { status: Patient['oxygenationStatus'] }) => {
  const getIcon = () => {
    switch (status) {
      case 'Room Air': return <Wind className="w-3.5 h-3.5 mr-1" />;
      case 'Oxygenated': return <Activity className="w-3.5 h-3.5 mr-1" />;
      case 'Intubated': return <Syringe className="w-3.5 h-3.5 mr-1" />;
      case 'Tracheostomy': return <Stethoscope className="w-3.5 h-3.5 mr-1" />;
    }
  };
  return (
    <div className="flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-cyan-100 text-cyan-800 border-cyan-200 border shadow-sm">
      {getIcon()}
      {status}
    </div>
  );
};

const formatDob = (dob: string) => {
  if (!dob || dob === 'Not set') return '';
  if (!dob.includes('-')) return dob;
  const [year, month, day] = dob.split('-');
  return `${parseInt(day, 10)}/${parseInt(month, 10)}/${year}`;
};

const formatAdmissionDate = (ad?: string) => {
  if (!ad) return '';
  if (!ad.includes('-')) return ad;
  const [year, month, day] = ad.split('-');
  return `${parseInt(day, 10)}/${parseInt(month, 10)}/${year}`;
};

const getDaysSinceAdmission = (ad?: string) => {
  if (!ad) return null;
  const admissionDate = new Date(ad);
  if (isNaN(admissionDate.getTime())) return null;
  
  const today = new Date();
  
  // Normalize to UTC midnight 
  const adStart = Date.UTC(admissionDate.getFullYear(), admissionDate.getMonth(), admissionDate.getDate());
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  
  const diffMs = todayStart - adStart;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  return diffDays >= 0 ? diffDays : 0;
};

export const PatientCard: React.FC<{ patient: Patient; onClick?: () => void; onRestore?: (e: React.MouseEvent) => void; onDelete?: (e: React.MouseEvent) => void }> = ({ patient, onClick, onRestore, onDelete }) => {
  const pendingTasksCount = patient.tasks ? patient.tasks.filter(t => !t.completed).length : 0;
  
  return (
    <article 
      onClick={onClick}
      className={`relative flex flex-col rounded-2xl shadow-sm hover:shadow-md border overflow-hidden transition-all duration-200 cursor-pointer ${getStatusColor(patient.status).replace('bg-', 'bg-white hover:bg-')}`}
    >
      {/* Persistent Patient Identifier Header */}
      <div className={`px-4 py-3 text-white flex justify-between items-start ${getStatusHeaderColor(patient.status)}`}>
        <div className="flex flex-col">
          <h2 className="font-bold text-lg leading-tight tracking-tight">{patient.name}</h2>
          <div className="flex flex-col gap-0.5 mt-0.5 text-white/90">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium tracking-wide">
                DOB: {formatDob(patient.dob)}
              </span>
              <span className="w-1 h-1 rounded-full bg-white/50"></span>
              <span className="text-xs font-medium">{patient.age} y/o</span>
            </div>
            {patient.admissionDate && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium tracking-wide text-white/80">
                  Admitted: {formatAdmissionDate(patient.admissionDate)}
                </span>
                <span className="px-1.5 py-px bg-white/20 rounded-sm text-[9px] font-bold text-white/90 uppercase tracking-tighter">
                  Day {getDaysSinceAdmission(patient.admissionDate)}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0 ml-3">
          {patient.bedNumber && (
            <div className="py-1 px-3 bg-white text-slate-800 rounded-md font-extrabold text-sm shadow-sm ring-1 ring-black/5 leading-none">
              Bed {patient.bedNumber}
            </div>
          )}
          <div className="py-1 px-2.5 bg-black/25 rounded-md font-mono text-xs font-semibold shadow-inner border border-white/10">
            {patient.mrn}
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-12 flex flex-col gap-4 bg-white/60 backdrop-blur-xs flex-1">
        {/* Physician & Condition */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-700">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Diagnosis</span>
            <span className="font-semibold text-slate-800 leading-snug">{patient.diagnosis}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Attending</span>
            <span className="font-medium text-slate-800">{patient.physician}</span>
          </div>
          {(patient.consultants || patient.nurse) && (
            <div className="grid grid-cols-2 gap-3 md:col-span-2 mt-1 border-t border-slate-100 pt-2">
              {patient.consultants && (
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Consultants</span>
                  <span className="font-medium text-slate-800 text-xs">{patient.consultants}</span>
                </div>
              )}
              {patient.nurse && (
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-0.5">Nurse</span>
                  <span className="font-medium text-slate-800 text-xs">{patient.nurse}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Badges / Visual Tags */}
        <div className="flex flex-wrap gap-2 items-center mt-1">
          <CodeStatusBadge status={patient.codeStatus} />
          <OxygenationBadge status={patient.oxygenationStatus} />
          
          <span className={`px-2 py-0.5 ml-auto rounded-full text-[11px] font-bold uppercase tracking-wider border shadow-sm ${getStatusColor(patient.status)}`}>
            {patient.status}
          </span>
        </div>
      </div>

      {/* Pending Tasks MUST be placed bottom right corner exclusively. */}
      {pendingTasksCount > 0 && !onRestore && (
        <div 
          className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-white text-xs font-extrabold shadow-md ring-4 ring-white"
          title={`${pendingTasksCount} pending tasks`}
        >
          {pendingTasksCount}
        </div>
      )}

      {/* Restore Button for Discharged View */}
      {onRestore && onDelete && (
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <button
            onClick={onDelete}
            className="flex items-center justify-center px-4 py-2.5 rounded-full bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-bold shadow-sm transition-colors min-w-[70px]"
          >
            Delete
          </button>
          <button
            onClick={onRestore}
            className="flex items-center justify-center px-4 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-colors min-w-[70px]"
          >
            Restore
          </button>
        </div>
      )}
    </article>
  );
};
