
'use client';

import React, { useMemo } from 'react';
import type { Project, Claim, Variation, RequestForInformation, ExtensionOfTime, ScheduleItem, SovItem } from '@/lib/types';

// --- TYPE DEFINITIONS ---
type CompanySettings = {
  companyName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  logoPreview: string | null;
};

type ClaimReportProps = {
  project: Project;
  claim: Claim;
  companySettings: CompanySettings;
  variations: Variation[];
  rfis: RequestForInformation[];
  eots: ExtensionOfTime[];
  schedule: ScheduleItem[];
  sovItems: SovItem[];
  allClaims: Claim[];
};

// --- HELPER FUNCTIONS ---
const formatCurrency = (value: number | undefined) => {
    if (value === undefined || value === null || isNaN(value)) return '$0.00';
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(value);
};

const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        // Add time zone offset to prevent off-by-one day errors
        const utcDate = new Date(date.getTime() + date.getTimezoneOffset() * 60000);
        return utcDate.toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return '';
    }
}

// --- SUB-COMPONENTS ---
const ReportHeader: React.FC<{ settings: CompanySettings, claim: Claim }> = ({ settings, claim }) => (
  <div className="p-10 pb-4">
    <div className="flex justify-between items-start border-b pb-4">
      {settings.logoPreview && (
          <div className="relative h-16 w-32">
            <img src={settings.logoPreview} alt="Company Logo" style={{height: '100%', width: '100%', objectFit: 'contain'}} crossOrigin="anonymous" />
          </div>
      )}
      <div className="text-right">
        <p className="text-xs text-gray-600">{settings.address || '123 Main St, Adelaide, SA'}</p>
        <p className="text-xs text-gray-600">P: {settings.contactPhone || '(89) 1234 5678'}</p>
        <p className="text-xs text-gray-600">E: {settings.contactEmail || 'accounts@apexbuilders.com'}</p>
      </div>
    </div>
    <h2 className="text-center font-bold text-xl mt-4">
      PROGRESS CLAIM REPORT NO. {String(claim.claimNo).padStart(2, '0')}
    </h2>
  </div>
);

const ReportSection: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className }) => (
  <div className={`m-4 p-4 bg-gray-50 rounded-xl border border-gray-200 ${className}`}>
    {title && (
      <h3 className="text-center font-semibold text-white bg-primary rounded-lg py-1 mb-3 text-sm">
        {title}
      </h3>
    )}
    {children}
  </div>
);

const DetailGrid: React.FC<{ label: string, value: string | undefined }> = ({ label, value }) => (
    <div className='flex justify-between text-sm py-0.5'>
        <span className='text-gray-600'>{label}:</span>
        <span className='font-semibold text-gray-800'>{value || '-'}</span>
    </div>
);

const FinancialSummaryRow: React.FC<{label: string; value: number | undefined; isBold?: boolean, isTotal?: boolean, isSubtle?: boolean }> = ({ label, value, isBold, isTotal, isSubtle }) => (
    <div className={`flex justify-between text-sm py-1 px-2 my-0.5 rounded-md ${isTotal ? 'bg-primary text-white' : isSubtle ? 'bg-gray-100' : 'bg-white'} ${isBold ? 'font-bold' : ''}`}>
        <span>{label}</span>
        <span>{formatCurrency(value)}</span>
    </div>
)

const PageBreak: React.FC = () => <div style={{ pageBreakAfter: 'always' }}></div>;

const LandscapePage: React.FC<{children: React.ReactNode}> = ({ children }) => (
    <div>
        <style>{`@media print { @page { size: landscape; } }`}</style>
        {children}
    </div>
);

// --- MAIN REPORT COMPONENT ---
export const ClaimReport: React.FC<ClaimReportProps> = (props) => {
  const { project, claim, companySettings, variations, rfis, eots, schedule, allClaims, sovItems } = props;

  const approvedVariations = useMemo(() => variations.filter(v => v.status === 'Approved'), [variations]);
  const approvedVariationsTotal = useMemo(() => approvedVariations.reduce((sum, v) => sum + (v.value || 0), 0), [approvedVariations]);
  const revisedContractSum = (project.contractTotal || 0) + approvedVariationsTotal;

  const previousClaims = useMemo(() => {
    if (!Array.isArray(allClaims)) return [];
    return allClaims.filter(c => c.status === 'Approved' && c.id !== claim.id && c.claimNo < claim.claimNo);
  }, [allClaims, claim.id, claim.claimNo]);


  const allClaimableItems = useMemo(() => {
    const sovAsClaimable = (sovItems || []).map(item => ({
        id: item.id,
        description: item.description,
        value: item.value || 0,
    }));
    const variationsAsClaimable = approvedVariations.map(v => ({
        id: v.id,
        description: `${v.voNo}: ${v.description}`,
        value: v.value || 0,
    }));
    return [...sovAsClaimable, ...variationsAsClaimable];
  }, [sovItems, approvedVariations]);

  const progressBreakdown = useMemo(() => {
    if (!claim || !claim.claimItems) return [];
    
    return allClaimableItems.map((item, index) => {
        const prevClaimedValue = previousClaims
            .flatMap(c => c.claimItems || [])
            .filter(ci => ci.id === item.id)
            .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
        
        const currentClaimItem = claim.claimItems?.find(ci => ci.id === item.id);

        const thisPeriodValue = currentClaimItem?.thisPeriod || 0;
        const totalCompletedValue = prevClaimedValue + thisPeriodValue;
        
        const prevPercentage = item.value > 0 ? (prevClaimedValue / item.value) * 100 : 0;
        const currPercentage = item.value > 0 ? (thisPeriodValue / item.value) * 100 : 0;
        const totalPercentage = item.value > 0 ? (totalCompletedValue / item.value) * 100 : 0;

        return {
            itemNo: `${index + 1}.0`,
            description: item.description,
            contractValue: item.value,
            prevPerc: `${Math.round(prevPercentage)}%`,
            currPerc: `${Math.round(currPercentage)}%`,
            totalPerc: `${Math.round(totalPercentage)}%`,
            totalCompleted: totalCompletedValue,
        };
    });
  }, [allClaimableItems, claim, previousClaims]);

  const grossWorkCompleted = useMemo(() => (claim.claimItems || []).reduce((sum, item) => sum + (item.totalCompleted || 0), 0), [claim.claimItems]);
  
  const correctPreviouslyCertified = useMemo(() => {
    return previousClaims
      .flatMap(c => c.claimItems || [])
      .reduce((sum, ci) => sum + (ci.thisPeriod || 0), 0);
  }, [previousClaims]);

  const valueOfWorkThisPeriod = grossWorkCompleted - correctPreviouslyCertified;

  const retentionPercentage = claim.retentionPercentage || 0;
  const retentionOnGross = grossWorkCompleted * (retentionPercentage / 100);
  
  const netWorkCompleted = grossWorkCompleted - retentionOnGross;
  
  const netPreviouslyCertified = useMemo(() => {
      return previousClaims.reduce((acc, c) => {
          const claimTotal = (c.claimItems || []).reduce((s, i) => s + (i.thisPeriod || 0), 0);
          const retentionOnClaim = claimTotal * ((c.retentionPercentage || 0) / 100);
          return acc + (claimTotal - retentionOnClaim);
      }, 0);
  }, [previousClaims]);
  
  const totalAmountClaimedExGst = netWorkCompleted - netPreviouslyCertified;
  const gstAmount = totalAmountClaimedExGst * 0.10; // Assuming 10% GST
  const totalPayable = totalAmountClaimedExGst + gstAmount;
  
  const totalBreakdown = useMemo(() => {
    return progressBreakdown.reduce((acc, item) => {
        acc.contractValue += item.contractValue || 0;
        acc.totalCompleted += item.totalCompleted || 0;
        return acc;
    }, { contractValue: 0, totalCompleted: 0 });
  }, [progressBreakdown]);


  return (
    <div className="bg-white text-gray-800 font-sans">
      {/* --- PAGE 1 --- */}
      <div className="min-h-[1123px] flex flex-col">
        <ReportHeader settings={companySettings} claim={claim} />
        <div className="p-6 pt-2 grid grid-cols-2 gap-4">
            <ReportSection title="">
                <DetailGrid label="Project Name" value={project.name} />
                <DetailGrid label="Client" value={project.client} />
                <DetailGrid label="Site Address" value={project.address} />
                <DetailGrid label="Project Manager" value="John Smith" /> {/* Mock Data */}
            </ReportSection>
            <ReportSection title="">
                <DetailGrid label="Claim No" value={String(claim.claimNo).padStart(2, '0')} />
                <DetailGrid label="Claim Period" value={`${formatDate(claim.claimPeriodFrom)} - ${formatDate(claim.claimPeriodTo)}`} />
                <DetailGrid label="Date of Claim" value={formatDate(claim.claimDate)} />
                <DetailGrid label="Payment Due" value={formatDate(new Date(new Date(claim.claimDate).getTime() + 14 * 24*60*60*1000).toISOString())} />
            </ReportSection>
        </div>

        <div className="px-6">
            <ReportSection title="CONTRACT FINANCIAL SUMMARY">
                 <FinancialSummaryRow label="Original Contract Sum" value={project.contractTotal} isSubtle />
                 <FinancialSummaryRow label="(+) Approved Variations (Annex A)" value={approvedVariationsTotal} isSubtle />
                 <FinancialSummaryRow label="(=) REVISED CONTRACT SUM" value={revisedContractSum} isBold />
                 <FinancialSummaryRow label="Gross Value of Work Completed" value={grossWorkCompleted} isSubtle />
                 <FinancialSummaryRow label={`(-) Less Retention (${retentionPercentage}%)`} value={-retentionOnGross} isSubtle />
                 <FinancialSummaryRow label="(-) Less Previously Certified" value={-netPreviouslyCertified} isSubtle />
                 <FinancialSummaryRow label="TOTAL AMOUNT CLAIMED (Excl. GST)" value={totalAmountClaimedExGst} isBold />
                 <FinancialSummaryRow label="(+) GST (10%)" value={gstAmount} isSubtle />
                 <FinancialSummaryRow label="TOTAL PAYABLE THIS CLAIM (Incl. GST)" value={totalPayable} isTotal />
            </ReportSection>
        </div>

        <div className="px-6">
            <ReportSection title="VISUAL PROGRESS SUMMARY">
                <div className="relative h-48 w-full rounded-lg overflow-hidden">
                    <img 
                        src={claim.photoUrl || project.logoUrl || 'https://picsum.photos/seed/default/800/400'} 
                        alt="Site Photo" 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        crossOrigin="anonymous"
                        data-ai-hint="construction site"
                    />
                </div>
                <p className="text-center text-xs mt-2 font-semibold">Site Photo - {formatDate(claim.claimDate)}</p>
            </ReportSection>
        </div>
      </div>
      
      <PageBreak />
      
      {/* --- PAGE 2 --- */}
      <div className="min-h-[1123px] flex flex-col p-10">
        <p className="font-bold text-sm">CLAIM NO. {String(claim.claimNo).padStart(2, '0')} - PAGE 2</p>

        <ReportSection title="PROGRESS BREAKDOWN (SCHEDULE OF VALUES)" className="mt-4">
          <table className="w-full text-xs">
            <thead className='bg-gray-200'>
              <tr>
                <th className="p-2 text-left">Item</th>
                <th className="p-2 text-left">Description</th>
                <th className="p-2 text-right">Contract Value ($)</th>
                <th className="p-2 text-right">% Prev</th>
                <th className="p-2 text-right">% Curr</th>
                <th className="p-2 text-right">Total %</th>
                <th className="p-2 text-right">Total Completed ($)</th>
              </tr>
            </thead>
            <tbody>
              {progressBreakdown.map((item, index) => (
                <tr key={index} className="border-b even:bg-gray-100">
                  <td className="p-2">{item.itemNo}</td>
                  <td className="p-2">{item.description}</td>
                  <td className="p-2 text-right">{formatCurrency(item.contractValue)}</td>
                  <td className="p-2 text-right">{item.prevPerc}</td>
                  <td className="p-2 text-right">{item.currPerc}</td>
                  <td className="p-2 text-right">{item.totalPerc}</td>
                  <td className="p-2 text-right">{formatCurrency(item.totalCompleted)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="font-bold bg-gray-200">
                <tr>
                    <td colSpan={2} className="p-2 text-left">Total</td>
                    <td className="p-2 text-right">{formatCurrency(totalBreakdown.contractValue)}</td>
                    <td colSpan={3}></td>
                    <td className="p-2 text-right">{formatCurrency(totalBreakdown.totalCompleted)}</td>
                </tr>
            </tfoot>
          </table>
        </ReportSection>
        
        <div className="flex flex-col gap-4 mt-4">
            <ReportSection title="ANNEX A. VARIATIONS REGISTER">
                 <table className="w-full text-xs">
                     <thead><tr className="border-b"><th className="p-1 text-left">Item</th><th className="p-1 text-left">Name</th><th className="p-1 text-left">Type</th><th className="p-1 text-right">Value</th></tr></thead>
                     <tbody>
                         {(approvedVariations || []).map(v => (
                             <tr key={v.id}><td className="p-1">{v.voNo}</td><td className="p-1">{v.description}</td><td className="p-1">{v.status}</td><td className="p-1 text-right">{formatCurrency(v.value)}</td></tr>
                         ))}
                     </tbody>
                 </table>
            </ReportSection>
             <ReportSection title="ANNEX B. RFI REGISTER">
                 <table className="w-full text-xs">
                     <thead><tr className="border-b"><th className="p-1 text-left">Item</th><th className="p-1 text-left">Name</th><th className="p-1 text-right">Status</th></tr></thead>
                     <tbody>
                         {(rfis || []).map(r => (
                             <tr key={r.id}><td className="p-1">{`RFI-${String(r.rfiNo).padStart(2,'0')}`}</td><td className="p-1">{r.subject}</td><td className={`p-1 text-right font-semibold ${r.answer ? 'text-green-600' : 'text-red-600'}`}>{r.answer ? 'Closed' : 'OPEN'}</td></tr>
                         ))}
                     </tbody>
                 </table>
            </ReportSection>
             <ReportSection title="ANNEX C. EOT REGISTER">
                  <table className="w-full text-xs">
                     <thead><tr className="border-b"><th className="p-1 text-left">Item</th><th className="p-1 text-left">Name</th><th className="p-1 text-left">Type</th></tr></thead>
                     <tbody>
                         {(eots || []).filter(e=>e.status === 'Approved').map(e => (
                             <tr key={e.id}><td className="p-1">{`EOT-${String(e.eotNo).padStart(2,'0')}`}</td><td className="p-1">{e.reason}</td><td className="p-1">{e.status}</td></tr>
                         ))}
</tbody>
                 </table>
            </ReportSection>
        </div>
      </div>

      <PageBreak />
      
      {/* --- PAGE 3 --- */}
      <LandscapePage>
        <div className="min-h-[792px] flex flex-col p-10">
            <p className="font-bold text-sm">CLAIM NO. {String(claim.claimNo).padStart(2, '0')} - PAGE 3</p>
            <ReportSection title="ANNEX D. UPDATED SCHEDULE" className="mt-4 flex-grow flex flex-col">
              <table className="w-full text-xs">
                <thead className="bg-gray-200">
                  <tr>
                    <th className="p-2 text-left">Task Name</th>
                    <th className="p-2 text-center">Start Date</th>
                    <th className="p-2 text-center">Finish Date</th>
                    <th className="p-2 text-center">% Complete</th>
                  </tr>
                </thead>
                <tbody>
                  {(schedule || []).map((task) => (
                    <tr key={task.id} className="border-b even:bg-gray-100">
                      <td className="p-2">{task.name}</td>
                      <td className="p-2 text-center">{formatDate(task.startDate)}</td>
                      <td className="p-2 text-center">{formatDate(task.finishDate)}</td>
                      <td className="p-2 text-center">{task.percentageComplete}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ReportSection>
        </div>
      </LandscapePage>
    </div>
  );
};
