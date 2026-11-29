import { OxygenationStatus } from '../types';

export const getOxygenationColorClass = (status: OxygenationStatus | undefined | null) => {
  switch (status) {
    case 'Room Air': return 'text-slate-700 bg-slate-100 border-slate-200';
    case 'Oxygenated': return 'text-blue-800 bg-blue-100 border-blue-200';
    case 'Intubated': return 'text-rose-800 bg-rose-100 border-rose-200';
    case 'Tracheostomy': return 'text-purple-800 bg-purple-100 border-purple-200';
    default: return 'text-slate-700 bg-slate-100 border-slate-200';
  }
};

export const getOxygenationTextColorClass = (status: OxygenationStatus | undefined | null) => {
  switch (status) {
    case 'Room Air': return 'text-slate-700';
    case 'Oxygenated': return 'text-blue-600';
    case 'Intubated': return 'text-rose-600';
    case 'Tracheostomy': return 'text-purple-600';
    default: return 'text-slate-700';
  }
};

export const getOxygenationSelectClass = (status: OxygenationStatus | undefined | null) => {
  switch (status) {
    case 'Room Air': return 'text-slate-700 bg-slate-50 focus:border-slate-500 focus:ring-slate-500';
    case 'Oxygenated': return 'text-blue-700 bg-blue-50 focus:border-blue-500 focus:ring-blue-500';
    case 'Intubated': return 'text-rose-700 bg-rose-50 focus:border-rose-500 focus:ring-rose-500';
    case 'Tracheostomy': return 'text-purple-700 bg-purple-50 focus:border-purple-500 focus:ring-purple-500';
    default: return 'text-slate-700 bg-slate-50 focus:border-slate-500 focus:ring-slate-500';
  }
};
