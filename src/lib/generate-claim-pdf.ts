import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Claim, Project, Variation, ScheduleItem, RequestForInformation, ExtensionOfTime, SovItem } from './types';
import { format, differenceInDays } from 'date-fns';


// Extend the jsPDF type to include the autoTable method from the plugin
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

// --- THEME & STYLING CONSTANTS ---
const PRIMARY_COLOR_RGB = [245, 130, 32];
const TEXT_COLOR_DARK = [31, 41, 55];      // ~gray-800
const TEXT_COLOR_LIGHT = [107, 114, 128]; // ~gray-500
const BORDER_COLOR_LIGHT = [229, 231, 235]; // ~gray-200
const BACKGROUND_LIGHT_GRAY = [249, 250, 251]; // ~gray-50

const PAGE_MARGIN = 15;
const FONT_SIZE_NORMAL = 9;
const FONT_SIZE_LARGE = 12;
const FONT_SIZE_HEADER = 18;
const FONT_SIZE_SMALL = 8;
const CARD_PADDING = 10;
const CARD_BORDER_RADIUS = 3;


// --- FORMATTING HELPERS ---

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

const formatDateString = (dateString: string, formatStr = 'dd MMM yyyy') => {
  try {
    // Add time to treat date as local, avoiding timezone shifts
    return format(new Date(`${dateString}T00:00:00`), formatStr);
  } catch (e) {
    return 'N/A';
  }
}
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

// --- PDF DRAWING HELPERS ---

let pageNumber = 1;

const addPageWithFooter = (doc: jsPDF, y: { val: number }) => {
  // Add footer to current page before adding a new one
  doc.setFontSize(FONT_SIZE_SMALL);
  doc.setTextColor(TEXT_COLOR_LIGHT[0], TEXT_COLOR_LIGHT[1], TEXT_COLOR_LIGHT[2]);
  doc.text(`Page ${pageNumber}`, doc.internal.pageSize.getWidth() / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });

  // Add new page
  doc.addPage();
  pageNumber++;
  y.val = PAGE_MARGIN;
};

const drawCard = (doc: jsPDF, startY: number, height: number) => {
    doc.setFillColor(BACKGROUND_LIGHT_GRAY[0], BACKGROUND_LIGHT_GRAY[1], BACKGROUND_LIGHT_GRAY[2]);
    doc.setDrawColor(BORDER_COLOR_LIGHT[0], BORDER_COLOR_LIGHT[1], BORDER_COLOR_LIGHT[2]);
    doc.roundedRect(PAGE_MARGIN, startY, doc.internal.pageSize.getWidth() - (PAGE_MARGIN * 2), height, CARD_BORDER_RADIUS, CARD_BORDER_RADIUS, 'FD');
};

const addCardHeader = (doc: jsPDF, title: string, y: { val: number }) => {
    doc.setFontSize(FONT_SIZE_LARGE);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(TEXT_COLOR_DARK[0], TEXT_COLOR_DARK[1], TEXT_COLOR_DARK[2]);
    doc.text(title, PAGE_MARGIN + CARD_PADDING, y.val + CARD_PADDING);
    y.val += CARD_PADDING + 8;
    doc.setDrawColor(BORDER_COLOR_LIGHT[0], BORDER_COLOR_LIGHT[1], BORDER_COLOR_LIGHT[2]);
    doc.line(PAGE_MARGIN + CARD_PADDING, y.val, doc.internal.pageSize.getWidth() - PAGE_MARGIN - CARD_PADDING, y.val);
    y.val += CARD_PADDING;
};


// --- MAIN PDF GENERATION FUNCTION ---
export const generateClaimPdf = async (project: Project, claim: Claim) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    let y = { val: PAGE_MARGIN };
    pageNumber = 1;

    // --- DATA FETCHING ---
    const companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');
    const allClaims: Claim[] = JSON.parse(localStorage.getItem(`claims_${project.id}`) || '[]');
    const variations: Variation[] = JSON.parse(localStorage.getItem(`variations_${project.id}`) || '[]');
    
    // --- FINANCIAL CALCULATIONS ---
    const approvedVariationsTotal = variations.filter(v => v.status === 'Approved').reduce((s, v) => s + v.value, 0);
    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    const previousClaims = allClaims.filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo);
    const previousClaimsTotal = previousClaims.reduce((total, c) => {
        return total + (c.claimItems || []).reduce((sub, item) => sub + item.thisPeriod, 0);
    }, 0);
    
    const thisClaimTotal = (claim.claimItems || []).reduce((sum, item) => sum + item.thisPeriod, 0);
    const totalClaimedToDate = previousClaimsTotal + thisClaimTotal;
    const balanceToClaim = revisedContractValue - totalClaimedToDate;
    
    const retentionThis = thisClaimTotal * (claim.retentionPercentage / 100);
    const gstThis = (thisClaimTotal - retentionThis) * 0.10;
    const totalDueThisClaim = thisClaimTotal - retentionThis + gstThis;

    // ====================================================================
    // PAGE 1: COVER & HIGH-LEVEL SUMMARY
    // ====================================================================
    
    // Header
    if (companySettings.logoPreview) {
        doc.addImage(companySettings.logoPreview, 'PNG', PAGE_MARGIN, PAGE_MARGIN, 30, 15, undefined, 'FAST');
    }
    
    doc.setFontSize(FONT_SIZE_HEADER);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(TEXT_COLOR_DARK[0], TEXT_COLOR_DARK[1], TEXT_COLOR_DARK[2]);
    doc.text('PROGRESS CLAIM', doc.internal.pageSize.getWidth() - PAGE_MARGIN, PAGE_MARGIN + 10, { align: 'right' });
    y.val += 30;

    // Project Details Card
    drawCard(doc, y.val, 40);
    y.val += CARD_PADDING;
    doc.setFontSize(FONT_SIZE_LARGE);
    doc.setFont('helvetica', 'bold');
    doc.text(project.name, PAGE_MARGIN + CARD_PADDING, y.val);
    y.val += 6;
    doc.setFontSize(FONT_SIZE_NORMAL);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(TEXT_COLOR_LIGHT[0], TEXT_COLOR_LIGHT[1], TEXT_COLOR_LIGHT[2]);
    doc.text(`Client: ${project.client}`, PAGE_MARGIN + CARD_PADDING, y.val);
    y.val += 5;
    doc.text(`Address: ${project.address || 'N/A'}`, PAGE_MARGIN + CARD_PADDING, y.val);
    y.val += 15;
    
    // Claim Details
    doc.autoTable({
        startY: y.val - 5,
        body: [
            ['Claim No:', formatClaimNo(claim.claimNo)],
            ['Claim Date:', formatDateString(claim.claimDate)],
            ['Claim Period:', `${formatDateString(claim.claimPeriodFrom)} - ${formatDateString(claim.claimPeriodTo)}`],
        ],
        theme: 'plain',
        styles: { font: 'helvetica', fontSize: FONT_SIZE_NORMAL, textColor: TEXT_COLOR_DARK },
        columnStyles: { 0: { fontStyle: 'bold' } },
        margin: { left: PAGE_MARGIN + CARD_PADDING }
    });
    
    y.val = doc.autoTable.previous.finalY + 15;
    
    // Financial Summary Card
    const summaryCardHeight = 65;
    drawCard(doc, y.val, summaryCardHeight);
    addCardHeader(doc, 'Claim Summary', y);
    
    doc.autoTable({
        startY: y.val,
        body: [
            ['Revised Contract Value', formatCurrency(revisedContractValue)],
            ['Total Claimed to Date', formatCurrency(totalClaimedToDate)],
            ['Balance to Claim', formatCurrency(balanceToClaim)],
            [{content: '', colSpan: 2, styles: {cellPadding: 1}}], // Spacer
            [{content: 'Amount Due This Claim', styles: {fontStyle: 'bold'}}, {content: formatCurrency(totalDueThisClaim), styles: {fontStyle: 'bold'}}],
        ],
        theme: 'plain',
        styles: { font: 'helvetica', fontSize: FONT_SIZE_NORMAL, textColor: TEXT_COLOR_DARK, cellPadding: { top: 2, right: 0, bottom: 2, left: 0 } },
        columnStyles: { 1: { halign: 'right' } },
        margin: { left: PAGE_MARGIN + CARD_PADDING, right: PAGE_MARGIN + CARD_PADDING }
    });
    y.val += summaryCardHeight;

    // ====================================================================
    // PAGE 2: CLAIM BREAKDOWN
    // ====================================================================
    addPageWithFooter(doc, y);
    
    doc.setFontSize(FONT_SIZE_HEADER);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(TEXT_COLOR_DARK[0], TEXT_COLOR_DARK[1], TEXT_COLOR_DARK[2]);
    doc.text('Claim Breakdown', PAGE_MARGIN, y.val);
    y.val += 15;
    
    const claimItemsBody = (claim.claimItems || []).map(item => [
        item.descriptionOfWork,
        formatCurrency(item.total),
        formatCurrency(item.previous),
        `${(item.percentage || 0).toFixed(2)}%`,
        formatCurrency(item.thisPeriod),
        formatCurrency(item.totalCompleted || 0),
        formatCurrency(item.balance || 0),
    ]);

    const totalClaimItems = (claim.claimItems || []).reduce((acc, item) => {
        acc.total += item.total;
        acc.previous += item.previous;
        acc.thisPeriod += item.thisPeriod;
        acc.totalCompleted += item.totalCompleted || 0;
        acc.balance += item.balance || 0;
        return acc;
    }, { total: 0, previous: 0, thisPeriod: 0, totalCompleted: 0, balance: 0 });

    doc.autoTable({
        startY: y.val,
        head: [['Description', 'Value', 'Prev. Claimed', 'Comp. %', 'This Period', 'Total Comp.', 'Balance']],
        body: claimItemsBody,
        foot: [[
            { content: 'Totals', styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } },
            { content: formatCurrency(totalClaimItems.total), styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } },
            { content: formatCurrency(totalClaimItems.previous), styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } }, 
            '',
            { content: formatCurrency(totalClaimItems.thisPeriod), styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } },
            { content: formatCurrency(totalClaimItems.totalCompleted), styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } },
            { content: formatCurrency(totalClaimItems.balance), styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GRAY } }
        ]],
        theme: 'grid',
        headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255, fontStyle: 'bold' },
        footStyles: { textColor: TEXT_COLOR_DARK },
        styles: { font: 'helvetica', fontSize: FONT_SIZE_SMALL, cellPadding: 2 },
        columnStyles: { 
            0: { cellWidth: 55 },
            1: { halign: 'right' }, 
            2: { halign: 'right' }, 
            3: { halign: 'right' }, 
            4: { halign: 'right' }, 
            5: { halign: 'right' }, 
            6: { halign: 'right' } 
        },
        didDrawPage: (data) => {
            // Add a header for subsequent pages of the table
            if (data.pageNumber > 2) {
                doc.setFontSize(FONT_SIZE_HEADER);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(TEXT_COLOR_DARK[0], TEXT_COLOR_DARK[1], TEXT_COLOR_DARK[2]);
                doc.text('Claim Breakdown (continued)', PAGE_MARGIN, PAGE_MARGIN);
            }
        }
    });

    // --- Final page number and save ---
    addPageWithFooter(doc, y);
    // Delete the extra blank page that gets added at the end
    if (doc.internal.pages.length - 1 > pageNumber) {
        doc.deletePage(doc.internal.pages.length - 1);
    }
    
    doc.save(`progress-claim-${formatClaimNo(claim.claimNo)}-${project.name}.pdf`);
};
