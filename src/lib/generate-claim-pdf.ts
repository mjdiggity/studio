import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Claim, Project, Variation, ScheduleItem, RequestForInformation, ExtensionOfTime, SovItem } from './types';

// Extend the jsPDF type to include the autoTable method from the plugin
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

// App's primary color: hsl(28 92% 54%) converted to RGB
const PRIMARY_COLOR_RGB = [245, 130, 32]; 

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleDateString();
  } catch (e) {
    return 'N/A';
  }
}
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

const PAGE_MARGIN = 15;
const FONT_SIZE_NORMAL = 10;
const FONT_SIZE_LARGE = 14;
const FONT_SIZE_HEADER = 20;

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
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(FONT_SIZE_LARGE);
    doc.setTextColor(PRIMARY_COLOR_RGB[0], PRIMARY_COLOR_RGB[1], PRIMARY_COLOR_RGB[2]);
    doc.text(title, PAGE_MARGIN, y.val);
    y.val += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(FONT_SIZE_NORMAL);
    doc.setTextColor(0, 0, 0);
};

export const generateClaimPdf = async (project: Project, claim: Claim) => {
    const doc = new jsPDF();
    let y = { val: PAGE_MARGIN };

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
    
    // --- Page 1: Header ---
    if (companySettings.logoPreview) {
        doc.addImage(companySettings.logoPreview, 'PNG', PAGE_MARGIN, y.val, 40, 20);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(FONT_SIZE_HEADER);
    doc.text('Progress Claim', doc.internal.pageSize.getWidth() - PAGE_MARGIN, y.val + 5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    
    y.val += 25;

    // --- Project & Claim Info ---
    doc.autoTable({
        startY: y.val,
        body: [
            [{ content: 'Project:', styles: { fontStyle: 'bold' } }, project.name],
            [{ content: 'Address:', styles: { fontStyle: 'bold' } }, project.address || 'N/A'],
            [{ content: 'Client:', styles: { fontStyle: 'bold' } }, project.client],
        ],
        tableWidth: 'auto',
        theme: 'plain',
        styles: { fontSize: FONT_SIZE_NORMAL, cellPadding: { top: 0.5, right: 2, bottom: 0.5, left: 0 } },
        columnStyles: { 0: { cellWidth: 25 } },
        margin: { left: PAGE_MARGIN }
    });

    const claimTableX = doc.internal.pageSize.getWidth() - 80 - PAGE_MARGIN;
    doc.autoTable({
        startY: y.val,
        body: [
            [{ content: 'Claim No:', styles: { fontStyle: 'bold' } }, formatClaimNo(claim.claimNo)],
            [{ content: 'Claim Date:', styles: { fontStyle: 'bold' } }, formatDate(claim.claimDate)],
            [{ content: 'Claim Period:', styles: { fontStyle: 'bold' } }, `${formatDate(claim.claimPeriodFrom)} - ${formatDate(claim.claimPeriodTo)}`],
        ],
        tableWidth: 'auto',
        theme: 'plain',
        styles: { fontSize: FONT_SIZE_NORMAL, cellPadding: { top: 0.5, right: 0, bottom: 0.5, left: 1 } },
        columnStyles: { 0: { cellWidth: 25, halign: 'right' }, 1: {halign: 'right'} },
        margin: { right: PAGE_MARGIN }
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

    addSectionHeader(doc, 'Financial Summary', y);
    doc.autoTable({
        startY: y.val,
        head: [['', 'Contract Value', 'Previously Approved', 'This Claim']],
        body: [
            ['Original Contract', formatCurrency(project.contractTotal), formatCurrency(prevOriginal), formatCurrency(thisOriginal)],
            ['Approved Variations', formatCurrency(approvedVariationsTotal), formatCurrency(prevVariations), formatCurrency(thisVariations)],
            [{ content: 'Revised Contract', styles: { fontStyle: 'bold' } }, { content: formatCurrency(revisedContractValue), styles: { fontStyle: 'bold' } }, { content: formatCurrency(totalPrevious), styles: { fontStyle: 'bold' } }, { content: formatCurrency(totalThisPeriod), styles: { fontStyle: 'bold' } }],
            ['Cash Retention Held', '', `(${formatCurrency(totalPrevious * (claim.retentionPercentage / 100))})`, `(${formatCurrency(retentionThis)})`],
            ['GST (10%)', '', '', formatCurrency(gstThis)],
            [{ content: 'TOTAL AMOUNT DUE', styles: { fontStyle: 'bold', fontSize: 12, halign: 'right' } }, '', '', { content: formatCurrency(totalThisPeriod - retentionThis + gstThis), styles: { fontStyle: 'bold', fontSize: 12 } }],
        ],
        theme: 'grid',
        headStyles: { fillColor: PRIMARY_COLOR_RGB },
        columnStyles: {
            0: { fontStyle: 'normal' },
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right' },
        },
        didDrawPage: (data) => {
          // Add footer
          doc.setFontSize(8);
          doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
        }
    });
    y.val = doc.autoTable.previous.finalY + 10;
    
    // --- Detailed Claim Items ---
    addNewPage(doc, y);
    addSectionHeader(doc, 'Claim Breakdown', y);
    const claimItemsBody = (claim.claimItems || []).map(item => [
        item.descriptionOfWork,
        formatCurrency(item.total),
        formatCurrency(item.previous),
        `${(item.percentage || 0).toFixed(2)}%`,
        formatCurrency(item.thisPeriod),
        formatCurrency(item.balance || 0),
    ]);

    const totalClaimItems = (claim.claimItems || []).reduce((acc, item) => {
        acc.total += item.total;
        acc.previous += item.previous;
        acc.thisPeriod += item.thisPeriod;
        acc.balance += item.balance || 0;
        return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, balance: 0 });

    doc.autoTable({
        startY: y.val,
        head: [['Description', 'Total Value', 'Prev. Claimed', 'Comp. %', 'This Period', 'Balance']],
        body: claimItemsBody,
        foot: [[
            { content: 'Totals', styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.total), styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.previous), styles: { fontStyle: 'bold' } },
            '',
            { content: formatCurrency(totalClaimItems.thisPeriod), styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.balance), styles: { fontStyle: 'bold' } }
        ]],
        theme: 'striped',
        headStyles: { fillColor: PRIMARY_COLOR_RGB },
        footStyles: { fillColor: [230, 230, 230], textColor: [0,0,0] },
        columnStyles: {
            1: { halign: 'right' },
            2: { halign: 'right' },
            3: { halign: 'right' },
            4: { halign: 'right' },
            5: { halign: 'right' },
        },
        didDrawPage: (data) => {
          doc.setFontSize(8);
          doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
        }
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
        foot: [[
            { content: 'Approved Total', colSpan: 2, styles: { fontStyle: 'bold', halign: 'right' } },
            { content: formatCurrency(approvedVariationsTotal), styles: { fontStyle: 'bold' } },
            ''
        ]],
        theme: 'striped',
        headStyles: { fillColor: PRIMARY_COLOR_RGB },
        footStyles: { fillColor: [230, 230, 230], textColor: [0,0,0] },
        columnStyles: { 2: { halign: 'right' } },
        didDrawPage: (data) => {
          doc.setFontSize(8);
          doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
        }
    });
    y.val = doc.autoTable.previous.finalY;
    
    // Schedule Summary
    if (scheduleItems.length > 0) {
        addSectionHeader(doc, 'Schedule Summary', { val: y.val += 10 });
        doc.autoTable({
            startY: y.val,
            head: [['Task', 'Start Date', 'Finish Date', '% Complete']],
            body: scheduleItems.map(t => [t.name, formatDate(t.startDate), formatDate(t.finishDate), `${t.percentageComplete}%`]),
            theme: 'striped',
            headStyles: { fillColor: PRIMARY_COLOR_RGB },
            didDrawPage: (data) => {
              doc.setFontSize(8);
              doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
            }
        });
        y.val = doc.autoTable.previous.finalY;
    }


    // EOTs Summary
    if(eots.length > 0) {
        if (y.val > 220) addNewPage(doc, y);
        addSectionHeader(doc, 'EOT Summary', { val: y.val += 10 });
        doc.autoTable({
            startY: y.val,
            head: [['EOT No.', 'Reason', 'Days Req.', 'Status']],
            body: eots.map(e => [`EOT-${String(e.eotNo).padStart(2, '0')}`, e.reason, e.daysRequested, e.status]),
            theme: 'striped',
            headStyles: { fillColor: PRIMARY_COLOR_RGB },
            didDrawPage: (data) => {
              doc.setFontSize(8);
              doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
            }
        });
        y.val = doc.autoTable.previous.finalY;
    }


    // RFIs Summary
    if(rfis.length > 0) {
        if (y.val > 220) addNewPage(doc, y);
        addSectionHeader(doc, 'RFI Summary', { val: y.val += 10 });
        doc.autoTable({
            startY: y.val,
            head: [['RFI No.', 'Subject', 'Date Req.', 'Status']],
            body: rfis.map(r => [`RFI-${String(r.rfiNo).padStart(2, '0')}`, r.subject, formatDate(r.dateRequested), r.answer ? 'Closed' : 'Open']),
            theme: 'striped',
            headStyles: { fillColor: PRIMARY_COLOR_RGB },
            didDrawPage: (data) => {
              doc.setFontSize(8);
              doc.text(`Page ${doc.internal.pages.length}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
            }
        });
    }


    // --- Save the PDF ---
    doc.save(`progress-claim-${formatClaimNo(claim.claimNo)}-${project.name}.pdf`);
};
