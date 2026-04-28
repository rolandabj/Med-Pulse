import React, { useState } from 'react';
import { CheckSquare, Square, Pencil, Trash2, X, Check, Bell, Plus, Building2 } from 'lucide-react';
import { Patient, Task, Unit } from '../types';

interface TasksViewProps {
  patients: Patient[];
  unit?: Unit;
  onUpdatePatient: (patient: Patient) => void;
  onUpdateUnit: (unit: Unit) => void;
  onNavigateToPatient: (patientId: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({ patients, unit, onUpdatePatient, onUpdateUnit, onNavigateToPatient }) => {
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskText, setEditTaskText] = useState('');
  const [editTaskAlarm, setEditTaskAlarm] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');

  const [isAddingUnitTask, setIsAddingUnitTask] = useState(false);
  const [newUnitTaskText, setNewUnitTaskText] = useState('');
  const [newUnitTaskAlarm, setNewUnitTaskAlarm] = useState('');

  // Extract all tasks and attach context
  const patientTasks = patients.flatMap(patient => 
    (patient.tasks || []).map(task => ({
      ...task,
      isUnitTask: false,
      patientId: patient.id,
      patientName: patient.name,
      patientMrn: patient.mrn,
      patientBed: patient.bedNumber,
      isDischarged: patient.isDischarged
    }))
  );

  const unitTasks = (unit?.tasks || []).map(task => ({
      ...task,
      isUnitTask: true,
      unitId: unit.id,
      unitName: unit.name
  }));

  const allTasks = [...patientTasks, ...unitTasks].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const pendingTasks = allTasks.filter(t => !t.completed);
  const completedTasks = allTasks.filter(t => t.completed);

  const handleAddUnitTask = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!newUnitTaskText.trim() || !unit) return;
    
    const newTask: Task = {
      id: crypto.randomUUID(),
      text: newUnitTaskText,
      timestamp: new Date().toISOString(),
      completed: false,
      alarmTime: newUnitTaskAlarm ? new Date(newUnitTaskAlarm).toISOString() : undefined
    };
    
    onUpdateUnit({ ...unit, tasks: [...(unit.tasks || []), newTask] });
    setNewUnitTaskText('');
    setNewUnitTaskAlarm('');
    setIsAddingUnitTask(false);
  };

  const handleToggleTask = (e: React.MouseEvent, task: any) => {
    e.stopPropagation();
    if (task.isUnitTask) {
        if (!unit) return;
        const updatedTasks = (unit.tasks || []).map(t => 
          t.id === task.id ? { ...t, completed: !t.completed } : t
        );
        onUpdateUnit({ ...unit, tasks: updatedTasks });
    } else {
        const patient = patients.find(p => p.id === task.patientId);
        if (!patient) return;
        const updatedTasks = (patient.tasks || []).map(t => 
          t.id === task.id ? { ...t, completed: !t.completed } : t
        );
        onUpdatePatient({ ...patient, tasks: updatedTasks });
    }
  };

  const handleDeleteTask = (e: React.MouseEvent, task: any) => {
    e.stopPropagation();
    if (task.isUnitTask) {
        if (!unit) return;
        const updatedTasks = (unit.tasks || []).filter(t => t.id !== task.id);
        onUpdateUnit({ ...unit, tasks: updatedTasks });
    } else {
        const patient = patients.find(p => p.id === task.patientId);
        if (!patient) return;
        const updatedTasks = (patient.tasks || []).filter(t => t.id !== task.id);
        onUpdatePatient({ ...patient, tasks: updatedTasks });
    }
  };

  const startEditTask = (e: React.MouseEvent, task: any) => {
    e.stopPropagation();
    setEditingTaskId(task.id);
    setEditTaskText(task.text);
    setEditTaskAlarm(task.alarmTime ? new Date(task.alarmTime).toISOString().slice(0, 16) : '');
  };

  const saveEditTask = (e: React.MouseEvent, task: any) => {
    e.stopPropagation();
    if (!editTaskText.trim()) return;
    
    if (task.isUnitTask) {
        if (!unit) return;
        const updatedTasks = (unit.tasks || []).map(t => 
          t.id === task.id ? { ...t, text: editTaskText, alarmTime: editTaskAlarm ? new Date(editTaskAlarm).toISOString() : undefined } : t
        );
        onUpdateUnit({ ...unit, tasks: updatedTasks });
    } else {
        const patient = patients.find(p => p.id === task.patientId);
        if (!patient) return;
        
        const updatedTasks = (patient.tasks || []).map(t => 
          t.id === task.id ? { ...t, text: editTaskText, alarmTime: editTaskAlarm ? new Date(editTaskAlarm).toISOString() : undefined } : t
        );
        
        onUpdatePatient({ ...patient, tasks: updatedTasks });
    }
    setEditingTaskId(null);
  };


  const renderTask = (task: any) => (
    <div key={`${task.isUnitTask ? 'unit' : 'patient'}-${task.id}`} className={`bg-white rounded-xl shadow-sm border ${task.isUnitTask ? 'border-amber-200' : 'border-slate-200'} p-4 mb-3 transition-colors hover:bg-slate-50 relative ${!task.isUnitTask ? 'cursor-pointer' : ''}`} onClick={() => !task.isUnitTask && onNavigateToPatient(task.patientId)}>
      <div className="flex items-start gap-4">
        
        <div className="flex-1 min-w-0">
          {editingTaskId === task.id ? (
            <div className="flex flex-col sm:flex-row items-center gap-2 mb-2" onClick={e => e.stopPropagation()}>
              <input 
                type="text" 
                value={editTaskText}
                onChange={(e) => setEditTaskText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveEditTask(e as any, task)}
                className="w-full sm:flex-1 p-1.5 text-sm font-medium border-b-2 border-indigo-500 outline-none bg-indigo-50 text-slate-800 rounded-t-sm"
                autoFocus
              />
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                   type="datetime-local"
                   value={editTaskAlarm}
                   onChange={(e) => setEditTaskAlarm(e.target.value)}
                   className="flex-1 sm:flex-none p-1 border-b-2 border-indigo-500 bg-indigo-50 text-slate-700 text-xs outline-none"
                />
                <button onClick={(e) => saveEditTask(e, task)} className="text-indigo-600 hover:text-indigo-800 p-1.5 hover:bg-indigo-50 rounded-lg shrink-0">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={(e) => { e.stopPropagation(); setEditingTaskId(null); }} className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <p className={`text-sm font-medium mb-1.5 break-words ${task.completed ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
              {task.text}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
            {task.isUnitTask ? (
              <span className="flex items-center gap-1 bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-bold">
                <Building2 className="w-3 h-3" />
                Unit: {task.unitName}
              </span>
            ) : (
              <>
                <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-bold">{task.patientName}</span>
                <span>•</span>
                <span>MRN: {task.patientMrn}</span>
                {task.patientBed && (
                  <>
                    <span>•</span>
                    <span>Bed {task.patientBed}</span>
                  </>
                )}
              </>
            )}
            {task.alarmTime && (
              <>
                <span>•</span>
                <span className={`flex items-center gap-1 font-bold ${new Date(task.alarmTime) < new Date() && !task.completed ? 'text-red-600' : 'text-indigo-600'}`}>
                  <Bell className="w-3 h-3" />
                  {new Date(task.alarmTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </span>
              </>
            )}
            {task.isDischarged && !task.isUnitTask && (
              <span className="ml-2 text-blue-500 text-sm md:text-base capitalize">Discharged</span>
            )}
          </div>
        </div>

        {editingTaskId !== task.id && (
          <div className="flex items-center gap-1 shrink-0 ml-2" onClick={e => e.stopPropagation()}>
            <button 
              onClick={(e) => handleToggleTask(e, task)}
              className={`p-1.5 rounded-lg transition-colors ${task.completed ? 'text-emerald-500 hover:bg-emerald-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
              aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
            >
              {task.completed ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
            </button>
            <button 
              onClick={(e) => startEditTask(e, task)}
              className="text-slate-400 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
              aria-label="Edit task"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button 
              onClick={(e) => handleDeleteTask(e, task)}
              className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
              aria-label="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-4 md:p-6 lg:p-8 max-w-4xl mx-auto w-full">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800">
          Tasks
        </h2>
        {unit && (
          <button 
            onClick={() => setIsAddingUnitTask(!isAddingUnitTask)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm transition-colors text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Unit Task
          </button>
        )}
      </div>

      {isAddingUnitTask && (
        <div className="mb-6 bg-indigo-50 p-4 rounded-xl border border-indigo-100 flex flex-col sm:flex-row items-center gap-3">
          <input 
            type="text"
            placeholder={`Task for ${unit?.name || 'Unit'}`}
            value={newUnitTaskText}
            onChange={(e) => setNewUnitTaskText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddUnitTask(e as any)}
            className="flex-1 p-2.5 rounded-lg border border-indigo-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm w-full"
            autoFocus
          />
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input 
              type="datetime-local" 
              value={newUnitTaskAlarm}
              onChange={(e) => setNewUnitTaskAlarm(e.target.value)}
              className="p-2 border border-indigo-200 rounded-lg text-sm flex-1 sm:flex-none focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button 
              onClick={handleAddUnitTask}
              className="p-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-bold transition-colors"
            >
              Add
            </button>
            <button 
              onClick={() => setIsAddingUnitTask(false)}
              className="p-2.5 bg-white text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 font-bold transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`flex-1 py-3 px-4 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === 'pending'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Pending
          <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-black ${
            activeTab === 'pending' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {pendingTasks.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={`flex-1 py-3 px-4 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === 'completed'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
        >
          Completed
          <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-black ${
            activeTab === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {completedTasks.length}
          </span>
        </button>
      </div>

      <div>
        {activeTab === 'pending' && (
          pendingTasks.length === 0 ? (
            <p className="text-slate-500 text-sm font-medium text-center py-8 bg-white border border-slate-200 border-dashed rounded-xl">
              No pending tasks.
            </p>
          ) : (
            <div className="space-y-1">
              {pendingTasks.map(renderTask)}
            </div>
          )
        )}
        
        {activeTab === 'completed' && (
          completedTasks.length === 0 ? (
            <p className="text-slate-500 text-sm font-medium text-center py-8 bg-white border border-slate-200 border-dashed rounded-xl">
              No completed tasks.
            </p>
          ) : (
            <div className="space-y-1">
              {completedTasks.map(renderTask)}
            </div>
          )
        )}
      </div>
    </div>
  );
};

