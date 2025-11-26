import { Project, Variation, Claim, Rfi, Eot, ScheduleTask } from './types';

export const projects: Project[] = [
  {
    id: 'p1',
    name: 'Metropolis Tower',
    client: 'Stark Industries',
    startDate: '2023-01-15',
    finishDate: '2025-06-30',
    contractTotal: 150000000,
    imageUrl: 'https://picsum.photos/seed/edifice1/600/400',
    imageHint: 'construction building',
  },
  {
    id: 'p2',
    name: 'Quantum Data Center',
    client: 'Wayne Enterprises',
    startDate: '2023-03-01',
    finishDate: '2024-09-15',
    contractTotal: 75000000,
    imageUrl: 'https://picsum.photos/seed/edifice2/600/400',
    imageHint: 'office interior',
  },
  {
    id: 'p3',
    name: 'Serenity Gardens',
    client: 'Queen Consolidated',
    startDate: '2023-05-20',
    finishDate: '2024-12-22',
    contractTotal: 32000000,
    imageUrl: 'https://picsum.photos/seed/edifice3/600/400',
    imageHint: 'building facade',
  },
];

export const variations: Variation[] = [
  {
    id: 'v1',
    projectId: 'p1',
    vo: 'V1',
    description: 'Additional floor for executive lounge',
    value: 2500000,
    eotDays: 30,
    status: 'Approved',
  },
  {
    id: 'v2',
    projectId: 'p1',
    vo: 'V2',
    description: 'Change of facade material from steel to vibranium',
    value: 10000000,
    eotDays: 60,
    status: 'Proposed',
  },
  {
    id: 'v3',
    projectId: 'p2',
    vo: 'V1',
    description: 'Upgrade server cooling system',
    value: 500000,
    eotDays: 14,
    status: 'Approved',
  },
  {
    id: 'v4',
    projectId: 'p2',
    vo: 'V2',
    description: 'Request for additional security features',
    value: 750000,
    eotDays: 0,
    status: 'Rejected',
  },
];

export const claims: Claim[] = [
  {
    id: 'c1',
    projectId: 'p1',
    claimNo: 1,
    periodFrom: '2023-01-15',
    periodTo: '2023-02-14',
    claimDate: '2023-02-20',
    status: 'Approved',
    retention: 5,
    items: [
      { description: 'Site Establishment', total: 1000000, previous: 0, thisPeriod: 1000000 },
      { description: 'Excavation & Foundations', total: 5000000, previous: 0, thisPeriod: 2500000 },
    ],
  },
  {
    id: 'c2',
    projectId: 'p1',
    claimNo: 2,
    periodFrom: '2023-02-15',
    periodTo: '2023-03-14',
    claimDate: '2023-03-20',
    status: 'Draft',
    retention: 5,
    items: [
      { description: 'Site Establishment', total: 1000000, previous: 1000000, thisPeriod: 0 },
      { description: 'Excavation & Foundations', total: 5000000, previous: 2500000, thisPeriod: 2500000 },
      { description: 'Structural Steel', total: 15000000, previous: 0, thisPeriod: 5000000 },
    ],
  },
];

export const rfis: Rfi[] = [
    { id: 'rfi1', projectId: 'p1', rfiNo: 'RFI-001', date: '2023-02-01', question: 'Clarification on beam specification for Level 5', status: 'Closed', response: 'Refer to structural drawing S-102 Rev B.' },
    { id: 'rfi2', projectId: 'p1', rfiNo: 'RFI-002', date: '2023-03-10', question: 'Confirmation of specified window glazing type', status: 'Open' },
];

export const eots: Eot[] = [
    { id: 'eot1', projectId: 'p1', eotNo: 'EOT-001', date: '2023-02-25', description: 'Inclement weather delay - 5 days', daysClaimed: 5, status: 'Approved'},
    { id: 'eot2', projectId: 'p1', eotNo: 'EOT-002', date: '2023-04-01', description: 'Delay in client-side material supply', daysClaimed: 10, status: 'Pending'},
];

export const scheduleTasks: ScheduleTask[] = [
    { id: 't1', projectId: 'p1', name: 'Pre-construction', startDate: '2023-01-15', finishDate: '2023-02-28', completed: 100 },
    { id: 't2', projectId: 'p1', name: 'Substructure', startDate: '2023-03-01', finishDate: '2023-06-30', completed: 75 },
    { id: 't3', projectId: 'p1', name: 'Superstructure', startDate: '2023-07-01', finishDate: '2024-05-31', completed: 20 },
    { id: 't4', projectId: 'p1', name: 'Facade', startDate: '2024-01-01', finishDate: '2024-10-31', completed: 0 },
    { id: 't5', projectId: 'p1', name: 'MEP & Interiors', startDate: '2024-06-01', finishDate: '2025-04-30', completed: 0 },
    { id: 't6', projectId: 'p1', name: 'Handover', startDate: '2025-05-01', finishDate: '2025-06-30', completed: 0 },
];
