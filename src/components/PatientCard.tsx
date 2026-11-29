import React from 'react';
import { Patient } from '../types';
import { formatDob, formatDate, getDaysSinceAdmission } from '../utils/dateFormatter';
import { getOxygenationColorClass } from '../utils/colors';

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
  return (
    <div className={`flex items-center px-2 py-0.5 rounded-md text-xs font-medium border shadow-sm ${getOxygenationColorClass(status)}`}>
      {status}
    </div>
  );
};








export const PatientCard: React.FC<{ patient: Patient; onClick?: () => void; onTasksClick?: (e: React.MouseEvent) => void; onRestore?: (e: React.MouseEvent) => void; onDelete?: (e: React.MouseEvent) => void }> = ({ patient, onClick, onTasksClick, onRestore, onDelete }) => {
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
                  Admitted: {formatDate(patient.admissionDate)}
                </span>
                {getDaysSinceAdmission(patient.admissionDate) !== null && (
                  <span className="px-1.5 py-px bg-white/20 rounded-sm text-[9px] font-bold text-white/90 uppercase tracking-tighter whitespace-nowrap">
                    Day {getDaysSinceAdmission(patient.admissionDate)}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0 ml-3">
          {patient.bedNumber && (
            <div className="py-1 px-3 bg-white text-slate-800 rounded-md font-extrabold text-sm shadow-sm ring-1 ring-black/5 leading-none">
              {patient.bedNumber}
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

        {/* Allergies - HIGH VISIBILITY */}
        {patient.allergies && !patient.allergies.toUpperCase().includes('NKA') && !patient.allergies.toUpperCase().includes('NONE') && !patient.allergies.toUpperCase().includes('NO KNOWN ALLERGIES') ? (
          <div className="mt-2 bg-red-50 border border-red-200 rounded-lg p-2.5 flex flex-col">
            <span className="text-[10px] text-red-500 font-bold uppercase tracking-widest mb-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
              Allergies
            </span>
            <span className="font-bold text-red-700 text-sm leading-snug">{patient.allergies}</span>
          </div>
        ) : patient.allergies && (
          <div className="mt-2 bg-slate-50 border border-slate-100 rounded-lg p-2 flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Allergies</span>
            <span className="font-medium text-slate-600 text-xs">{patient.allergies}</span>
          </div>
        )}

        {/* Card Note */}
        {patient.cardNote && (
          <div className="mt-2 bg-amber-50/60 border border-amber-200/50 rounded-lg p-2.5 flex flex-col">
            <span className="text-[10px] text-amber-600 font-bold uppercase tracking-widest mb-0.5">Note</span>
            <span className="font-medium text-slate-700 text-xs leading-normal">{patient.cardNote}</span>
          </div>
        )}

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
        <button 
          onClick={onTasksClick}
          aria-label={`${pendingTasksCount} pending tasks`}
          className="absolute bottom-2 right-2 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full bg-rose-500 text-white text-[9px] sm:text-[10px] font-extrabold shadow-md ring-2 sm:ring-[3px] ring-white hover:bg-rose-600 transition-colors cursor-pointer"
          title={`${pendingTasksCount} pending tasks`}
        >
          {pendingTasksCount}
        </button>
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
