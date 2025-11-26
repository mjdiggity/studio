export interface Project {
  id: string;
  name: string;
  client: string;
  startDate: string;
  finishDate: string;
  contractTotal: number;
  imageUrl: string;
  imageHint: string;
}

export interface Variation {
  id: string;
  projectId: string;
  vo: string;
  description: string;
  value: number;
  eotDays: number;
  status: 'Proposed' | 'Approved' | 'Rejected';
  attachment?: string;
}

export interface Claim {
  id: string;
  projectId: string;
  claimNo: number;
  periodFrom: string;
  periodTo: string;
  claimDate: string;
  status: 'Draft' | 'Approved';
  items: ClaimItem[];
  retention: number;
}

export interface ClaimItem {
  description: string;
  total: number;
  previous: number;
  thisPeriod: number;
}

export interface Rfi {
  id: string;
  projectId: string;
  rfiNo: string;
  date: string;
  question: string;
  status: 'Open' | 'Closed';
  response?: string;
}

export interface Eot {
  id: string;
  projectId: string;
  eotNo: string;
  date: string;
  description: string;
  daysClaimed: number;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ScheduleTask {
  id: string;
  projectId: string;
  name: string;
  startDate: string;
  finishDate: string;
  completed: number;
}
