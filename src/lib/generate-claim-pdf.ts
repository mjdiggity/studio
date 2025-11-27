import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { Claim, Project, Variation, ScheduleItem, RequestForInformation, ExtensionOfTime, SovItem } from './types';
import { format, differenceInDays, addDays } from 'date-fns';


// Extend the jsPDF type to include the autoTable method from the plugin
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

// App's primary color: hsl(28 92% 54%) converted to RGB
const PRIMARY_COLOR_RGB = [245, 130, 32];
const MUTED_COLOR_RGB = [244, 244, 245]; // bg-muted
const BORDER_COLOR_RGB = [228, 228, 231]; // border

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);

const formatDateString = (dateString: string) => {
  try {
    // Add time to treat date as local, avoiding timezone shifts
    return format(new Date(`${dateString}T00:00:00`), 'dd MMM yyyy');
  } catch (e) {
    return 'N/A';
  }
}
const formatClaimNo = (num: number) => `PC-${String(num).padStart(2, '0')}`;

const PAGE_MARGIN = 15;
const FONT_SIZE_NORMAL = 10;
const FONT_SIZE_LARGE = 14;
const FONT_SIZE_HEADER = 24;
const FONT_SIZE_SMALL = 8;


// --- HELPER FUNCTIONS ---

const addPageNumber = (doc: jsPDF) => {
    doc.setFontSize(FONT_SIZE_SMALL);
    doc.setTextColor(150);
    const pageNum = doc.internal.pages.length - 1;
    doc.text(`Page ${pageNum}`, doc.internal.pageSize.getWidth() - PAGE_MARGIN, doc.internal.pageSize.getHeight() - 10, { align: 'right' });
};


const addNewPage = (doc: jsPDF, y: { val: number }) => {
  addPageNumber(doc);
  doc.addPage();
  y.val = PAGE_MARGIN;
};

const addSectionHeader = (doc: jsPDF, title: string, y: { val: number }) => {
    if (y.val > 250) { 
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

const drawDonutChart = (doc: jsPDF, x: number, y: number, radius: number, data: { value: number, color: number[] }[]) => {
    const total = data.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return;

    let startAngle = 0;
    const lineWidth = 5;

    data.forEach(item => {
        const angle = (item.value / total) * 360;
        doc.setDrawColor(item.color[0], item.color[1], item.color[2]);
        doc.setLineWidth(lineWidth);
        
        for (let i = 0; i < angle; i += 0.5) {
            const currentRad = (startAngle + i) * Math.PI / 180;
            const nextRad = (startAngle + i + 0.5) * Math.PI / 180;
            doc.line(x + radius * Math.cos(currentRad), y + radius * Math.sin(currentRad), x + radius * Math.cos(nextRad), y + radius * Math.sin(nextRad));
        }
        startAngle += angle;
    });
};

// --- MAIN PDF GENERATION FUNCTION ---
export const generateClaimPdf = async (project: Project, claim: Claim) => {
    const doc = new jsPDF('p', 'mm', 'a4');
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
    
    // --- FINANCIAL CALCULATIONS ---
    const approvedVariationsTotal = variations.filter(v => v.status === 'Approved').reduce((s, v) => s + v.value, 0);
    const revisedContractValue = project.contractTotal + approvedVariationsTotal;

    const previousClaims = allClaims.filter(c => c.status === 'Approved' && c.claimNo < claim.claimNo);
    const getPreviouslyClaimed = (isVariation: boolean) => previousClaims
        .flatMap(c => c.claimItems || [])
        .filter(ci => ((isVariation ? approvedVariationsAsSov : sovItems).some(i => i.id === ci.id)))
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);

    const prevOriginal = getPreviouslyClaimed(false);
    const prevVariations = getPreviouslyClaimed(true);

    const getThisClaimValue = (isVariation: boolean) => (claim.claimItems || [])
        .filter(ci => ((isVariation ? approvedVariationsAsSov : sovItems).some(i => i.id === ci.id)))
        .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
    
    const thisOriginal = getThisClaimValue(false);
    const thisVariations = getThisClaimValue(true);
    
    const totalThisPeriod = thisOriginal + thisVariations;
    const totalPrevious = prevOriginal + prevVariations;
    const totalClaimedToDate = totalPrevious + totalThisPeriod;
    const balanceToClaim = revisedContractValue - totalClaimedToDate;
    const retentionThis = totalThisPeriod * (claim.retentionPercentage / 100);
    const gstThis = (totalThisPeriod - retentionThis) * 0.10;
    const totalDueThisClaim = totalThisPeriod - retentionThis + gstThis;

    // ====================================================================
    // --- PAGE 1: COVER PAGE ---
    // ====================================================================
    // Background Image
    if(project.logoUrl) {
        doc.addImage(project.logoUrl, 'JPEG', 0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight());
        // Add a semi-transparent overlay to make text readable
        doc.setFillColor(0, 0, 0, 0.6);
        doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
    }

    // Company Logo
    if (companySettings.logoPreview) {
        doc.addImage(companySettings.logoPreview, 'PNG', PAGE_MARGIN, PAGE_MARGIN, 40, 20);
    }
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(FONT_SIZE_HEADER + 10);
    doc.setFont('helvetica', 'bold');
    doc.text('PROGRESS CLAIM', PAGE_MARGIN, 100);
    
    doc.setFontSize(FONT_SIZE_NORMAL);
    doc.setFont('helvetica', 'normal');
    
    // Project Details Table on Cover
    doc.autoTable({
        startY: 110,
        body: [
            ['Project:', project.name],
            ['Client:', project.client],
            ['Claim No:', formatClaimNo(claim.claimNo)],
            ['Claim Date:', formatDateString(claim.claimDate)]
        ],
        theme: 'plain',
        styles: { textColor: 255, fontSize: FONT_SIZE_LARGE },
        columnStyles: { 0: { fontStyle: 'bold' } },
    });

    // ====================================================================
    // --- PAGE 2: FINANCIAL SUMMARY ---
    // ====================================================================
    addNewPage(doc, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(FONT_SIZE_HEADER);
    doc.setTextColor(0,0,0);
    doc.text('Progress Claim Summary', PAGE_MARGIN, y.val);
    y.val += 15;

    // --- Donut Chart & Legend ---
    const chartX = 145;
    const chartY = y.val + 20;
    const chartRadius = 25;
    drawDonutChart(doc, chartX, chartY, chartRadius, [
        { value: totalClaimedToDate, color: PRIMARY_COLOR_RGB },
        { value: balanceToClaim, color: BORDER_COLOR_RGB }
    ]);
    
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`${(totalClaimedToDate / revisedContractValue * 100).toFixed(1)}%`, chartX, chartY + 2, { align: 'center' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('Claimed', chartX, chartY + 7, { align: 'center' });

    // Legend
    doc.setFillColor(PRIMARY_COLOR_RGB[0], PRIMARY_COLOR_RGB[1], PRIMARY_COLOR_RGB[2]);
    doc.rect(chartX - chartRadius, chartY + chartRadius + 5, 3, 3, 'F');
    doc.text('Claimed To Date', chartX - chartRadius + 5, chartY + chartRadius + 7.5);
    
    doc.setFillColor(BORDER_COLOR_RGB[0], BORDER_COLOR_RGB[1], BORDER_COLOR_RGB[2]);
    doc.rect(chartX - chartRadius, chartY + chartRadius + 12, 3, 3, 'F');
    doc.text('Balance To Claim', chartX - chartRadius + 5, chartY + chartRadius + 14.5);


    // --- Project Info Table ---
    doc.autoTable({
        startY: y.val,
        body: [
            [{ content: 'Project:', styles: { fontStyle: 'bold' } }, project.name],
            [{ content: 'Address:', styles: { fontStyle: 'bold' } }, project.address || 'N/A'],
            [{ content: 'Claim Period:', styles: { fontStyle: 'bold' } }, `${formatDateString(claim.claimPeriodFrom)} to ${formatDateString(claim.claimPeriodTo)}`],
        ],
        tableWidth: 110,
        theme: 'plain',
        styles: { fontSize: FONT_SIZE_NORMAL, cellPadding: { top: 1, right: 2, bottom: 1, left: 0 } },
        columnStyles: { 0: { cellWidth: 30 } },
        margin: { left: PAGE_MARGIN }
    });

    y.val = doc.autoTable.previous.finalY + 10;
    
    // --- Financial Summary Table ---
    addSectionHeader(doc, 'Summary of Claim', y);
    doc.autoTable({
        startY: y.val,
        head: [['', 'Contract Value', 'Previously Claimed', 'This Claim']],
        body: [
            ['Original Contract', formatCurrency(project.contractTotal), formatCurrency(prevOriginal), formatCurrency(thisOriginal)],
            ['Approved Variations', formatCurrency(approvedVariationsTotal), formatCurrency(prevVariations), formatCurrency(thisVariations)],
            [{ content: 'Revised Contract', styles: { fontStyle: 'bold', fillColor: MUTED_COLOR_RGB } }, { content: formatCurrency(revisedContractValue), styles: { fontStyle: 'bold', fillColor: MUTED_COLOR_RGB } }, { content: formatCurrency(totalPrevious), styles: { fontStyle: 'bold', fillColor: MUTED_COLOR_RGB } }, { content: formatCurrency(totalThisPeriod), styles: { fontStyle: 'bold', fillColor: MUTED_COLOR_RGB } }],
            ['Less: Retention Held', '', `(${formatCurrency(totalPrevious * (claim.retentionPercentage / 100))})`, `(${formatCurrency(retentionThis)})`],
            ['Add: GST (10%)', '', '', formatCurrency(gstThis)],
            [{ content: 'TOTAL AMOUNT DUE', colSpan: 3, styles: { fontStyle: 'bold', fontSize: 12, halign: 'right' } }, { content: formatCurrency(totalDueThisClaim), styles: { fontStyle: 'bold', fontSize: 12 } }],
        ],
        theme: 'grid',
        headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255 },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    });
    y.val = doc.autoTable.previous.finalY + 15;

    // ====================================================================
    // --- PAGE 3: CLAIM BREAKDOWN ---
    // ====================================================================
    addNewPage(doc, y);
    addSectionHeader(doc, 'Claim Breakdown', y);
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
            { content: 'Totals', styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.total), styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.previous), styles: { fontStyle: 'bold' } }, '',
            { content: formatCurrency(totalClaimItems.thisPeriod), styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.totalCompleted), styles: { fontStyle: 'bold' } },
            { content: formatCurrency(totalClaimItems.balance), styles: { fontStyle: 'bold' } }
        ]],
        theme: 'striped',
        headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255 },
        footStyles: { fillColor: MUTED_COLOR_RGB, textColor: 0, fontStyle: 'bold' },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    });
    y.val = doc.autoTable.previous.finalY;

    // ====================================================================
    // --- SUBSEQUENT PAGES: SUMMARIES ---
    // ====================================================================

    // --- Schedule Summary (Gantt) ---
    if (scheduleItems.length > 0) {
        addNewPage(doc, y);
        addSectionHeader(doc, 'Project Schedule Snapshot', y);
        
        const scheduleStart = new Date(project.startDate);
        const scheduleEnd = new Date(project.finishDate);
        const totalDays = differenceInDays(scheduleEnd, scheduleStart);
        const chartWidth = doc.internal.pageSize.getWidth() - (PAGE_MARGIN * 2) - 50; // 50 for labels

        y.val += 5;

        scheduleItems.slice(0, 15).forEach(task => { // Limit tasks to avoid huge pages
            if(y.val > 270) {
              addNewPage(doc, y);
              addSectionHeader(doc, 'Project Schedule Snapshot (cont.)', y);
            }
            const taskStart = new Date(task.startDate);
            const taskEnd = new Date(task.finishDate);
            
            const startOffset = differenceInDays(taskStart, scheduleStart);
            const duration = differenceInDays(taskEnd, taskStart);

            const startX = PAGE_MARGIN + 50 + (startOffset / totalDays) * chartWidth;
            const barWidth = (duration / totalDays) * chartWidth;
            const completeWidth = barWidth * (task.percentageComplete / 100);

            doc.setFontSize(FONT_SIZE_NORMAL);
            doc.setTextColor(50);
            doc.text(task.name, PAGE_MARGIN, y.val + 4, { maxWidth: 48 });

            // Background bar
            doc.setFillColor(MUTED_COLOR_RGB[0], MUTED_COLOR_RGB[1], MUTED_COLOR_RGB[2]);
            doc.rect(startX, y.val, barWidth, 6, 'F');
            // Progress bar
            doc.setFillColor(PRIMARY_COLOR_RGB[0], PRIMARY_COLOR_RGB[1], PRIMARY_COLOR_RGB[2]);
            doc.rect(startX, y.val, completeWidth, 6, 'F');

            y.val += 10;
        });
    }

    // --- Variations, EOTs, RFIs ---
    addNewPage(doc, y);
    addSectionHeader(doc, 'Project Registers', y);
    
    doc.autoTable({
        startY: y.val,
        head: [['VO No.', 'Description', 'Value', 'Status']],
        body: variations.map(v => [v.voNo, v.description, formatCurrency(v.value), v.status]),
        foot: [[ { content: 'Approved Total', colSpan: 2, styles: { fontStyle: 'bold', halign: 'right' } }, { content: formatCurrency(approvedVariationsTotal), styles: { fontStyle: 'bold' } }, '' ]],
        theme: 'striped',
        headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255 },
        footStyles: { fillColor: MUTED_COLOR_RGB, textColor: 0, fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' } },
        margin: { bottom: 10 }
    });
    y.val = doc.autoTable.previous.finalY;
    
    if(eots.length > 0) {
        if (y.val > 220) addNewPage(doc, y);
        y.val += 10;
        doc.autoTable({
            startY: y.val,
            head: [['EOT No.', 'Reason', 'Days Req.', 'Status']],
            body: eots.map(e => [`EOT-${String(e.eotNo).padStart(2, '0')}`, e.reason, e.daysRequested, e.status]),
            theme: 'striped',
            headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255 },
            margin: { bottom: 10 }
        });
        y.val = doc.autoTable.previous.finalY;
    }

    if(rfis.length > 0) {
        if (y.val > 220) addNewPage(doc, y);
        y.val += 10;
        doc.autoTable({
            startY: y.val,
            head: [['RFI No.', 'Subject', 'Date Req.', 'Status']],
            body: rfis.map(r => [`RFI-${String(r.rfiNo).padStart(2, '0')}`, r.subject, formatDateString(r.dateRequested), r.answer ? 'Closed' : 'Open']),
            theme: 'striped',
            headStyles: { fillColor: PRIMARY_COLOR_RGB, textColor: 255 }
        });
    }

    // --- Add final page number and save ---
    addPageNumber(doc);
    doc.save(`progress-claim-${formatClaimNo(claim.claimNo)}-${project.name}.pdf`);
};
