import React, { useRef, useState, useEffect } from 'react';
import { useData } from '../providers/DataProvider';
import { Printer, Clock, User, Users, AlertCircle, CheckSquare } from 'lucide-react';
import { formatDob, formatDateTime, formatDate, getDaysSinceAdmission } from '../utils/dateFormatter';
import { Patient, Note } from '../types';
import { getOxygenationColorClass } from '../utils/colors';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';

const getStatusBadge = (status: Patient['status'] | string) => {
  switch (status) {
    case 'Stable': return 'bg-emerald-100 text-emerald-800';
    case 'Unstable': return 'bg-amber-100 text-amber-800';
    case 'Critical': return 'bg-red-100 text-red-800';
    case 'Deceased': return 'bg-slate-200 text-slate-800';
    default: return 'bg-indigo-100 text-indigo-700';
  }
};

const PatientReportCard = ({ patient, unitName }: { patient: Patient; unitName?: string }) => {
  const pendingTasks = patient.tasks?.filter(t => !t.completed) || [];
  const completedTasks = patient.tasks?.filter(t => t.completed) || [];
  const { activeUserId } = useData();
  const [notes, setNotes] = useState<Note[]>(patient.notes || []);

  useEffect(() => {
    if (!activeUserId || !patient.id) return;
    const notesRef = collection(db, 'users', activeUserId, 'patients', patient.id, 'notes');
    const q = query(notesRef, orderBy('timestamp', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setNotes(snap.docs.map(d => ({ id: d.id, ...d.data() } as Note)));
    }, (err) => {
      console.warn("Failed to fetch notes for handoff:", err);
    });
    return () => unsub();
  }, [activeUserId, patient.id]);
  
  return (
    <div id={`patient-report-${patient.id}`} className="break-inside-avoid border border-slate-200 rounded-xl p-5 bg-slate-50/50 scroll-mt-6">
      <div className="flex justify-between items-start mb-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className="text-lg font-bold text-slate-900">{patient.name}</h3>
            {patient.bedNumber && (
              <span className="px-2 py-0.5 bg-slate-200 text-slate-700 text-xs font-bold rounded">
                Bed {patient.bedNumber}
              </span>
            )}
            {unitName && (
              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded border border-indigo-100/70">
                {unitName}
              </span>
            )}
            <span className={`px-2 py-0.5 text-xs font-bold rounded uppercase tracking-wider ${getStatusBadge(patient.status)}`}>
              {patient.status}
            </span>
          </div>
          <div className="text-sm text-slate-600 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">MRN:</span>
              {patient.mrn || 'N/A'}
            </div>
            {(patient.age || patient.dob) && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-700">Age/DOB:</span>
                {patient.age ? `${patient.age} y/o` : ''} {patient.dob ? `(${formatDob(patient.dob)})` : ''}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Diagnosis:</span>
              {patient.diagnosis || 'None'}
            </div>
            {patient.admissionDate && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-700">Admitted:</span>
                {formatDate(patient.admissionDate)}
                {getDaysSinceAdmission(patient.admissionDate) !== null && (
                  <span className="px-1.5 py-px border border-slate-200 bg-slate-100 rounded text-[10px] font-bold text-slate-600 uppercase tracking-tighter ml-1 whitespace-nowrap">
                    Day {getDaysSinceAdmission(patient.admissionDate)}
                  </span>
                )}
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Attending:</span>
              {patient.physician || 'Unassigned'}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Nurse:</span>
              {patient.nurse || 'Unassigned'}
            </div>
            {patient.consultants && (
              <div className="flex items-center gap-1.5 sm:col-span-2">
                <span className="font-semibold text-slate-700">Consultants:</span>
                {patient.consultants}
              </div>
            )}
          </div>
        </div>
        
        <div className="text-right text-sm">
          <div className="font-medium text-slate-700">Code: <span className="font-bold text-slate-900 px-2 py-0.5 bg-slate-200 rounded">{patient.codeStatus || 'Full Code'}</span></div>
          <div className="text-slate-600 mt-1">O2: <span className={`font-medium px-2 py-0.5 rounded ${getOxygenationColorClass(patient.oxygenationStatus)}`}>{patient.oxygenationStatus || 'Room Air'}</span></div>
        </div>
      </div>

      <div className="space-y-4 mt-6">
        {patient.allergies && !patient.allergies.toUpperCase().includes('NKA') && !patient.allergies.toUpperCase().includes('NONE') && !patient.allergies.toUpperCase().includes('NO KNOWN ALLERGIES') ? (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-rose-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> Allergies
            </h4>
            <p className="text-sm font-medium text-rose-900">{patient.allergies}</p>
          </div>
        ) : patient.allergies && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Allergies
            </h4>
            <p className="text-sm font-medium text-slate-600">{patient.allergies}</p>
          </div>
        )}

        {patient.cardNote && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-1">Note</h4>
            <p className="text-sm text-amber-900">{patient.cardNote}</p>
          </div>
        )}

        {patient.history && (
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Medical/Surgical History</h4>
            <p className="text-sm text-slate-700">{patient.history}</p>
          </div>
        )}

        {patient.medications && patient.medications.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              Medications
            </h4>
            <p className="text-sm text-slate-700">{patient.medications.map(m => m.name).join(', ')}</p>
          </div>
        )}

        {notes && notes.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Clinical Notes</h4>
            <ul className="space-y-2">
              {notes.map(note => (
                <li key={note.id} className="text-sm bg-slate-50 p-2.5 rounded-md border border-slate-100">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">{formatDateTime(note.timestamp)}</div>
                  <div className="whitespace-pre-wrap text-slate-700">{note.text}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-1.5 text-sm uppercase tracking-wide">
            <CheckSquare className="w-4 h-4 text-indigo-500" />
            Pending Tasks ({pendingTasks.length})
          </h4>
          {pendingTasks.length > 0 ? (
            <ul className="space-y-2">
              {pendingTasks.map(task => (
                <li key={task.id} className="flex items-start gap-2 text-sm bg-white border border-slate-200 rounded-lg p-2.5 shadow-sm">
                  <div className="w-4 h-4 mt-0.5 rounded border-2 border-slate-300 flex-shrink-0" />
                  <div className="flex-1 text-slate-800">
                    <div className="font-medium">{task.text}</div>
                    <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                      <span>Added: {formatDateTime(task.timestamp)}</span>
                      {task.alarmTime && (
                        <span className={`font-semibold flex flex-wrap items-center gap-1 px-1.5 py-0.5 rounded border ${new Date(task.alarmTime).getTime() < Date.now() ? 'bg-red-50 text-red-600 border-red-100' : 'bg-purple-50 text-purple-600 border-purple-100'}`}>
                          <Clock className="w-3 h-3" />
                          Reminder: {formatDateTime(task.alarmTime)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 italic bg-white border border-slate-200 rounded-lg p-3">No pending tasks.</p>
          )}
        </div>
        
        <div>
          <h4 className="font-bold text-slate-800 mb-2 flex items-center gap-1.5 text-sm uppercase tracking-wide">
            <CheckSquare className="w-4 h-4 text-emerald-500" />
            Completed Tasks ({completedTasks.length})
          </h4>
          {completedTasks.length > 0 ? (
            <ul className="space-y-2">
              {completedTasks.map(task => (
                <li key={task.id} className="flex items-start gap-2 text-sm bg-slate-50 border border-slate-200 rounded-lg p-2.5 shadow-sm opacity-80">
                  <div className="w-4 h-4 mt-0.5 rounded border-2 border-emerald-500 bg-emerald-500 flex items-center justify-center flex-shrink-0 text-white">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <div className="flex-1 text-slate-600">
                    <div className="font-medium line-through">{task.text}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Added: {formatDateTime(task.timestamp)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 italic bg-white border border-slate-200 rounded-lg p-3">No completed tasks.</p>
          )}
        </div>
      </div>
    </div>
  );
};

interface HandoffViewProps {
  initialUnitId?: string;
}

export const HandoffView: React.FC<HandoffViewProps> = ({ initialUnitId }) => {
  const { patients, units } = useData();
  const printRef = useRef<HTMLDivElement>(null);
  
  const [selectedUnitId, setSelectedUnitId] = useState<string>(() => {
    if (initialUnitId && (initialUnitId === 'all' || units.some(u => u.id === initialUnitId))) {
      return initialUnitId;
    }
    return 'all';
  });
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'discharged'>('all');

  const unassignedPatients = patients.filter(p => !units.find(u => u.id === p.unitId));

  // Filter patients by unit without silently dropping unassigned patients when viewing "all"
  const unitFilteredPatients = patients
    .filter(p => {
      if (selectedUnitId === 'all') return true;
      if (selectedUnitId === 'unassigned') {
        return !units.find(u => u.id === p.unitId);
      }
      return p.unitId === selectedUnitId;
    })
    .sort((a, b) => {
      // Sort by bed number or name
      const bedA = a.bedNumber || '';
      const bedB = b.bedNumber || '';
      if (bedA !== bedB) return bedA.localeCompare(bedB, undefined, { numeric: true });
      return a.name.localeCompare(b.name);
    });

  const getPatientUnitName = (p: Patient) => {
    const u = units.find(unit => unit.id === p.unitId);
    return u ? u.name : (p.unitId ? 'Other Unit' : 'Unassigned');
  };

  const activePatients = unitFilteredPatients.filter(p => !p.isDischarged);
  const dischargedPatients = unitFilteredPatients.filter(p => p.isDischarged);

  const displayedActive = statusFilter === 'discharged' ? [] : activePatients;
  const displayedDischarged = statusFilter === 'active' ? [] : dischargedPatients;
  const displayedPatients = [...displayedActive, ...displayedDischarged];
  const totalDisplayed = displayedPatients.length;

  const printDocument = () => {
    window.print();
  };

  const selectedUnitName = selectedUnitId === 'all' 
    ? 'All Units' 
    : selectedUnitId === 'unassigned'
      ? 'Unassigned Unit'
      : units.find(u => u.id === selectedUnitId)?.name || 'Unknown Unit';

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-8">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Shift Handoff Report</h1>
          <p className="text-slate-500 mt-1">Summary of active patients, history, meds, notes, and pending tasks</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none min-w-[130px] cursor-pointer shadow-2xs"
          >
            <option value="all">All Units ({patients.length})</option>
            {units.map(u => {
              const count = patients.filter(p => p.unitId === u.id).length;
              return (
                <option key={u.id} value={u.id}>
                  {u.name} ({count})
                </option>
              );
            })}
            {unassignedPatients.length > 0 && (
              <option value="unassigned">
                Unassigned ({unassignedPatients.length})
              </option>
            )}
          </select>
          <button
            onClick={printDocument}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm font-medium transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Print Report</span>
          </button>
        </div>
      </div>

      {/* Quick Patient Navigation and Filter Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 mb-6 print:hidden flex flex-col gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Filter:</span>
            <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${statusFilter === 'all' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                All Patients ({unitFilteredPatients.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${statusFilter === 'active' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Active ({activePatients.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('discharged')}
                className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${statusFilter === 'discharged' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Discharged ({dischargedPatients.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-2xs">
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            <span>Showing {totalDisplayed} {totalDisplayed === 1 ? 'Patient' : 'Patients'}</span>
          </div>
        </div>

        {/* Quick Jump Anchors */}
        {totalDisplayed > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Jump to Patient:
            </span>
            {displayedPatients.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const el = document.getElementById(`patient-report-${p.id}`);
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors shadow-2xs cursor-pointer"
              >
                {p.bedNumber && (
                  <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
                    Bed {p.bedNumber}
                  </span>
                )}
                <span className="font-semibold">{p.name}</span>
                {p.isDischarged && (
                  <span className="text-[10px] text-amber-700 bg-amber-50 px-1 py-0.5 rounded font-bold">
                    Discharged
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-visible print:overflow-visible">
        {/* Printable Area */}
        <div className="p-6 md:p-8" ref={printRef}>
          <div className="border-b border-slate-200 pb-6 mb-6 print:mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 flex items-center flex-wrap gap-2">
                Shift Handoff Report - 
                <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100/50">
                  {selectedUnitName}
                </span>
              </h2>
              <p className="text-slate-500">Generated on {formatDateTime(new Date())}</p>
            </div>
            <div className="text-sm font-semibold text-slate-500 print:text-slate-700">
              Total Census: {totalDisplayed} {totalDisplayed === 1 ? 'Patient' : 'Patients'}
            </div>
          </div>

          <div className="space-y-8">
            {displayedActive.length === 0 && displayedDischarged.length === 0 ? (
              <p className="text-slate-500 italic py-8 text-center bg-slate-50 rounded-xl border border-slate-100">
                No patients found for this selection.
              </p>
            ) : (
              displayedActive.map(patient => (
                <PatientReportCard 
                  key={patient.id} 
                  patient={patient} 
                  unitName={selectedUnitId === 'all' ? getPatientUnitName(patient) : undefined} 
                />
              ))
            )}
          </div>

          {displayedDischarged.length > 0 && (
            <div className="mt-12 space-y-8 border-t border-slate-200 pt-8">
              <div className="border-b border-slate-200 pb-2 print:mb-4">
                <h2 className="text-xl font-bold text-slate-900">Discharged Patients</h2>
              </div>
              {displayedDischarged.map(patient => (
                <PatientReportCard 
                  key={patient.id} 
                  patient={patient} 
                  unitName={selectedUnitId === 'all' ? getPatientUnitName(patient) : undefined} 
                />
              ))}
            </div>
          )}

          {totalDisplayed > 0 && (
            <div className="mt-8 pt-4 border-t border-slate-100 text-center text-xs text-slate-400 font-medium">
              End of Handoff Report — {totalDisplayed} of {totalDisplayed} {totalDisplayed === 1 ? 'Patient' : 'Patients'} Displayed
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
