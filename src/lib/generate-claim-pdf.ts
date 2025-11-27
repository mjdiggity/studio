import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Claim, Project, Variation, ScheduleItem, RequestForInformation, ExtensionOfTime, SovItem } from './types';

// Extend the jsPDF type to include the autoTable method from the plugin
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

const PAGE_MARGIN = 15;
const FONT_SIZE_NORMAL = 10;
const FONT_SIZE_LARGE = 14;

// Helper to add a page and reset y position
const addNewPage = (doc: jsPDF, y: { val: number }) => {
  doc.addPage();
  y.val = PAGE_MARGIN;
};

// Helper for adding headers
const addSectionHeader = (doc: jsPDF, title: string, y: { val: number }) => {
    if (y.val > 250) { // Check if space is enough for a header and some content
        addNewPage(doc, y);
    }
    doc.setFontSize(FONT_SIZE_LARGE);
    doc.text(title, PAGE_MARGIN, y.val);
    y.val += 8;
    doc.setFontSize(FONT_SIZE_NORMAL);
};

export const generateClaimPdf = async (project: Project, claim: Claim) => {
    const doc = new jsPDF();
    let y = { val: PAGE_MARGIN }; // Use an object to pass y by reference

    // --- Fetch all data from localStorage ---
    const companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');
    const allClaims: Claim[] = JSON.parse(localStorage.getItem(`claims_${project.id}`) || '[]');
    const variations: Variation[] = JSON.parse(localStorage.getItem(`variations_${project.id}`) || '[]');
    const scheduleItems: ScheduleItem[] = JSON.parse(localStorage.getItem(`schedule_${project.id}`) || '[]');
    const rfis: RequestForInformation[] = JSON.parse(localStorage.getItem(`rfis_${project.id}`) || '[]');
    const eots: ExtensionOfTime[] = JSON.parse(localStorage.getItem(`eots_${project.id}`) || '[]');
    const sovItems: SovItem[] = JSON.parse(localStorage.getItem(`sov_${project.id}`) || '[]');
    const approvedVariationsAsSov: SovItem[] = variations
        .filter(v => v.status === 'Approved')
        .map(v => ({ id: v.id, projectId: v.projectId, description: `${v.voNo}: ${v.description}`, value: v.value }));
    const allClaimableItems: SovItem[] = [...sovItems, ...approvedVariationsAsSov];
    
    // --- Page 1: Header ---
    if (companySettings.logoPreview) {
        doc.addImage(companySettings.logoPreview, 'PNG', PAGE_MARGIN, y.val, 40, 20);
    }
    doc.setFontSize(FONT_SIZE_NORMAL);
    doc.text(companySettings.companyName || '', PAGE_MARGIN, y.val + 25);
    doc.text(companySettings.address || '', PAGE_MARGIN, y.val + 30);

    doc.setFontSize(18);
    doc.text('Progress Claim', 200, y.val, { align: 'right' });
    doc.setFontSize(FONT_SIZE_NORMAL);
    doc.text(`${formatClaimNo(claim.claimNo)}`, 200, y.val + 7, { align: 'right' });
    doc.text(`Date: ${formatDate(claim.claimDate)}`, 200, y.val + 12, { align: 'right' });
    y.val += 40;

    // --- Project Info ---
    doc.autoTable({
        startY: y.val,
        body: [
            ['Project:', project.name],
            ['Client:', project.client],
        ],
        theme: 'plain',
        styles: { fontSize: FONT_SIZE_NORMAL },
    });
    y.val = doc.autoTable.previous.finalY + 10;

    // --- Financial Summary Table ---
    const approvedVariationsTotal = variations.filter(v => v.status === 'Approved').reduce((s, v) => s + v.value, 0);
    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    const previousClaims = allClaims.filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo);
    const getPreviouslyClaimed = (isVariation: boolean) => previousClaims
        .flatMap(c => c.claimItems || [])
        .filter(ci => (isVariation ? approvedVariationsAsSov : sovItems).some(i => i.id === ci.id))
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);

    const prevOriginal = getPreviouslyClaimed(false);
    const prevVariations = getPreviouslyClaimed(true);

    const getThisClaimValue = (isVariation: boolean) => (claim.claimItems || [])
        .filter(ci => (isVariation ? approvedVariationsAsSov : sovItems).some(i => i.id === ci.id))
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
    
    const thisOriginal = getThisClaimValue(false);
    const thisVariations = getThisClaimValue(true);
    
    const totalThisPeriod = thisOriginal + thisVariations;
    const totalPrevious = prevOriginal + prevVariations;
    const retentionThis = totalThisPeriod * (claim.retentionPercentage / 100);
    const gstThis = (totalThisPeriod - retentionThis) * 0.10;


    doc.autoTable({
        startY: y.val,
        head: [['', 'Contract', 'Previously Approved', 'This Claim']],
        body: [
            ['Original Contract', formatCurrency(project.contractTotal), formatCurrency(prevOriginal), formatCurrency(thisOriginal)],
            ['Approved Variations', formatCurrency(approvedVariationsTotal), formatCurrency(prevVariations), formatCurrency(thisVariations)],
            [{ content: 'Revised Contract', styles: { fontStyle: 'bold' } }, { content: formatCurrency(revisedContractValue), styles: { fontStyle: 'bold' } }, { content: formatCurrency(totalPrevious), styles: { fontStyle: 'bold' } }, { content: formatCurrency(totalThisPeriod), styles: { fontStyle: 'bold' } }],
            ['Cash Retention', '', `(${formatCurrency(totalPrevious * (claim.retentionPercentage / 100))})`, `(${formatCurrency(retentionThis)})`],
            ['GST (10%)', '', '', formatCurrency(gstThis)],
            [{ content: 'TOTAL', styles: { fontStyle: 'bold', fontSize: 12 } }, '', '', { content: formatCurrency(totalThisPeriod - retentionThis + gstThis), styles: { fontStyle: 'bold', fontSize: 12 } }],
        ],
        theme: 'grid',
    });
    y.val = doc.autoTable.previous.finalY + 10;
    
    // --- Detailed Claim Items ---
    addSectionHeader(doc, 'Claim Breakdown', y);
    const claimItemsBody = (claim.claimItems || []).map(item => [
        item.descriptionOfWork,
        formatCurrency(item.total),
        formatCurrency(item.previous),
        formatCurrency(item.thisPeriod),
        formatCurrency(item.balance || 0),
    ]);
    doc.autoTable({
        startY: y.val,
        head: [['Description', 'Total', 'Previous', 'This Period', 'Balance']],
        body: claimItemsBody,
        theme: 'striped',
    });
    y.val = doc.autoTable.previous.finalY;

    // --- Summaries on New Pages ---
    
    // Variations Summary
    addNewPage(doc, y);
    addSectionHeader(doc, 'Variations Summary', y);
    doc.autoTable({
        startY: y.val,
        head: [['VO No.', 'Description', 'Value', 'Status']],
        body: variations.map(v => [v.voNo, v.description, formatCurrency(v.value), v.status]),
        theme: 'striped',
    });
    y.val = doc.autoTable.previous.finalY;
    
    // Schedule Summary
    addSectionHeader(doc, 'Schedule Summary', { val: y.val += 10 });
    doc.autoTable({
        startY: y.val,
        head: [['Task', 'Start Date', 'Finish Date', '% Complete']],
        body: scheduleItems.map(t => [t.name, formatDate(t.startDate), formatDate(t.finishDate), `${t.percentageComplete}%`]),
        theme: 'striped',
    });
    y.val = doc.autoTable.previous.finalY;

    // EOTs Summary
    addSectionHeader(doc, 'EOT Summary', { val: y.val += 10 });
    doc.autoTable({
        startY: y.val,
        head: [['EOT No.', 'Reason', 'Days Req.', 'Status']],
        body: eots.map(e => [`EOT-${String(e.eotNo).padStart(2, '0')}`, e.reason, e.daysRequested, e.status]),
        theme: 'striped',
    });
    y.val = doc.autoTable.previous.finalY;

    // RFIs Summary
    addSectionHeader(doc, 'RFI Summary', { val: y.val += 10 });
    doc.autoTable({
        startY: y.val,
        head: [['RFI No.', 'Subject', 'Date Req.', 'Status']],
        body: rfis.map(r => [`RFI-${String(r.rfiNo).padStart(2, '0')}`, r.subject, formatDate(r.dateRequested), r.answer ? 'Closed' : 'Open']),
        theme: 'striped',
    });

    // --- Save the PDF ---
    doc.save(`progress-claim-${formatClaimNo(claim.claimNo)}-${project.name}.pdf`);
};
