export interface Project {
  id: string;
  name: string;
  client: string;
  address?: string;
  startDate: string;
  finishDate: string;
  contractTotal: number;
  logoUrl?: string;
  companyId: string;
  variationsTotal?: number;
}

export interface Variation {
  id: string;
  projectId: string;
  voNo: string;
  description: string;
  value: number;
  eotDays: number;
  status: 'Proposed' | 'Approved' | 'Rejected';
  attachmentUrl?: string;
}

export interface Claim {
  id: string;
  projectId: string;
  claimNo: number;
  claimPeriodFrom: string;
  claimPeriodTo: string;
  claimDate: string;
  status: 'Draft' | 'Approved';
  claimItems: ClaimItem[];
  retentionPercentage: number;
  photoUrl?: string;
}

export interface SovItem {
  id: string;
  projectId: string;
  description: string;
  value: number;
}

export interface ClaimItem {
  id: string;
  claimId: string;
  descriptionOfWork: string;
  total: number;
  previous: number;
  thisPeriod: number;
  totalCompleted: number;
  percentage?: number;
  balance?: number;
}

export interface RequestForInformation {
  id: string;
  projectId: string;
  rfiNo: number;
  subject: string;
  details: string;
  dateRequested: string;
  dateDue: string;
  dateAnswered?: string;
  answer?: string;
}

export interface ExtensionOfTime {
  id: string;
  projectId: string;
  eotNo: number;
  reason: string;
  daysRequested: number;
  dateRequested: string;
  daysApproved?: number;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ScheduleItem {
  id: string;
  projectId: string;
  name: string;
  startDate: string;
  finishDate: string;
  percentageComplete: number;
}
