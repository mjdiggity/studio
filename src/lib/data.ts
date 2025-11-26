import {
  addDoc,
  collection,
  writeBatch,
  getFirestore,
} from 'firebase/firestore';
import { initializeFirebase } from '../firebase';
import type {
  Project,
  Variation,
  Claim,
  RequestForInformation,
  ExtensionOfTime,
  ScheduleItem,
} from './types';

// NOTE: This file is used to seed the database.
// It is not used in the app directly.

const { firestore } = initializeFirebase();
const companyId = 'acme-inc'; // Hardcoded for demo

const projectsData: Omit<Project, 'id' | 'companyId'>[] = [
  {
    name: 'Metropolis Tower',
    client: 'Stark Industries',
    startDate: '2023-01-15T00:00:00Z',
    finishDate: '2025-06-30T00:00:00Z',
    contractTotal: 150000000,
    logoUrl: 'https://picsum.photos/seed/edifice1/600/400',
  },
  {
    name: 'Quantum Data Center',
    client: 'Wayne Enterprises',
    startDate: '2023-03-01T00:00:00Z',
    finishDate: '2024-09-15T00:00:00Z',
    contractTotal: 75000000,
    logoUrl: 'https://picsum.photos/seed/edifice2/600/400',
  },
  {
    name: 'Serenity Gardens',
    client: 'Queen Consolidated',
    startDate: '2023-05-20T00:00:00Z',
    finishDate: '2024-12-22T00:00:00Z',
    contractTotal: 32000000,
    logoUrl: 'https://picsum.photos/seed/edifice3/600/400',
  },
];

async function seedDatabase() {
  const batch = writeBatch(firestore);

  try {
    console.log('Starting to seed database...');

    // Seed Projects
    const projectRefs = projectsData.map((proj) => {
      const projectRef = collection(
        firestore,
        'companies',
        companyId,
        'projects'
      );
      const docRef = addDoc(projectRef, { ...proj, companyId });
      // We can't use batch.add, so we will do it this way
      return docRef;
    });

    const resolvedProjectRefs = await Promise.all(projectRefs);
    const projectIds = resolvedProjectRefs.map((doc) => doc.id);

    // For simplicity, we'll associate all sub-collections with the first project
    const p1Id = projectIds[0];
    const p2Id = projectIds[1];

    if (p1Id) {
      // Variations for Project 1
      const variationsColP1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'variations');
      await addDoc(variationsColP1, { projectId: p1Id, voNo: 'V1', description: 'Additional floor for executive lounge', value: 2500000, eotDays: 30, status: 'Approved' });
      await addDoc(variationsColP1, { projectId: p1Id, voNo: 'V2', description: 'Change of facade material', value: 10000000, eotDays: 60, status: 'Proposed' });

      // Claims for Project 1
      const claimsColP1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'claims');
      const claim1Ref = await addDoc(claimsColP1, { projectId: p1Id, claimNo: 1, claimPeriodFrom: '2023-01-15T00:00:00Z', claimPeriodTo: '2023-02-14T00:00:00Z', claimDate: '2023-02-20T00:00:00Z', status: 'Approved', retentionHeld: 50000 });
      const claim2Ref = await addDoc(claimsColP1, { projectId: p1Id, claimNo: 2, claimPeriodFrom: '2023-02-15T00:00:00Z', claimPeriodTo: '2023-03-14T00:00:00Z', claimDate: '2023-03-20T00:00:00Z', status: 'Draft', retentionHeld: 100000 });
      
      // Claim Items for Claim 1
      const claimItemsCol1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'claims', claim1Ref.id, 'claimItems');
      await addDoc(claimItemsCol1, { claimId: claim1Ref.id, descriptionOfWork: 'Site Establishment', total: 1000000, previous: 0, thisPeriod: 1000000, totalCompleted: 1000000 });
      await addDoc(claimItemsCol1, { claimId: claim1Ref.id, descriptionOfWork: 'Excavation & Foundations', total: 5000000, previous: 0, thisPeriod: 2500000, totalCompleted: 2500000 });

      // Claim Items for Claim 2
      const claimItemsCol2 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'claims', claim2Ref.id, 'claimItems');
      await addDoc(claimItemsCol2, { claimId: claim2Ref.id, descriptionOfWork: 'Site Establishment', total: 1000000, previous: 1000000, thisPeriod: 0, totalCompleted: 1000000 });
      await addDoc(claimItemsCol2, { claimId: claim2Ref.id, descriptionOfWork: 'Excavation & Foundations', total: 5000000, previous: 2500000, thisPeriod: 2500000, totalCompleted: 5000000 });
      await addDoc(claimItemsCol2, { claimId: claim2Ref.id, descriptionOfWork: 'Structural Steel', total: 15000000, previous: 0, thisPeriod: 5000000, totalCompleted: 5000000 });

      // RFIs for Project 1
      const rfisColP1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'requestsForInformation');
      await addDoc(rfisColP1, { projectId: p1Id, subject: 'Clarification on beam spec', details: 'Details for beam spec on Level 5', dateRequested: '2023-02-01T00:00:00Z', dateDue: '2023-02-08T00:00:00Z', dateAnswered: '2023-02-05T00:00:00Z', answer: 'Refer to S-102 Rev B' });
      await addDoc(rfisColP1, { projectId: p1Id, subject: 'Window glazing type', details: 'Confirmation of specified window glazing type', dateRequested: '2023-03-10T00:00:00Z', dateDue: '2023-03-17T00:00:00Z' });

      // EOTs for Project 1
      const eotsColP1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'extensionsOfTime');
      await addDoc(eotsColP1, { projectId: p1Id, reason: 'Inclement weather', daysRequested: 5, dateRequested: '2023-02-25T00:00:00Z', daysApproved: 5, status: 'Approved' });
      await addDoc(eotsColP1, { projectId: p1Id, reason: 'Client-side material supply delay', daysRequested: 10, dateRequested: '2023-04-01T00:00:00Z', status: 'Pending' });

      // Schedule for Project 1
      const scheduleColP1 = collection(firestore, 'companies', companyId, 'projects', p1Id, 'scheduleItems');
      await addDoc(scheduleColP1, { projectId: p1Id, name: 'Pre-construction', startDate: '2023-01-15T00:00:00Z', finishDate: '2023-02-28T00:00:00Z', percentageComplete: 100 });
      await addDoc(scheduleColP1, { projectId: p1Id, name: 'Substructure', startDate: '2023-03-01T00:00:00Z', finishDate: '2023-06-30T00:00:00Z', percentageComplete: 75 });
      await addDoc(scheduleColP1, { projectId: p1Id, name: 'Superstructure', startDate: '2023-07-01T00:00:00Z', finishDate: '2024-05-31T00:00:00Z', percentageComplete: 20 });
    }
    
    if (p2Id) {
        // Variations for Project 2
        const variationsColP2 = collection(firestore, 'companies', companyId, 'projects', p2Id, 'variations');
        await addDoc(variationsColP2, { projectId: p2Id, voNo: 'V1', description: 'Upgrade server cooling', value: 500000, eotDays: 14, status: 'Approved' });
        await addDoc(variationsColP2, { projectId: p2Id, voNo: 'V2', description: 'Additional security features', value: 750000, eotDays: 0, status: 'Rejected' });
    }

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database: ', error);
  }
}

// Check a flag in local storage to prevent re-seeding
if (typeof window !== 'undefined') {
    if (localStorage.getItem('isDbSeeded') !== 'true') {
        seedDatabase().then(() => {
            localStorage.setItem('isDbSeeded', 'true');
        });
    }
}
export {};
