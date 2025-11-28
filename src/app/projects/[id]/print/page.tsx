'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams, useParams, notFound } from 'next/navigation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClaimReport } from '@/components/reports/claim-report';
import type { Project, Claim, Variation, RequestForInformation, ExtensionOfTime, ScheduleItem, SovItem } from '@/lib/types';


type CompanySettings = {
  companyName: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  logoPreview: string | null;
};

export default function PrintReportPage() {
  const { id: projectId } = useParams();
  const searchParams = useSearchParams();
  const claimId = searchParams.get('claimId');
  
  const [status, setStatus] = useState('Ready to generate.');
  const [isGenerating, setIsGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  
  const [reportData, setReportData] = useState<{
    project: Project;
    claim: Claim;
    companySettings: CompanySettings;
    variations: Variation[];
    rfis: RequestForInformation[];
    eots: ExtensionOfTime[];
    schedule: ScheduleItem[];
    sovItems: SovItem[];
    allClaims: Claim[];
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!projectId || !claimId) {
      setIsLoading(false);
      return;
    };

    try {
      // Defensively load data, defaulting to empty arrays if not found
      const savedProjects = JSON.parse(localStorage.getItem('projects') || '[]');
      const project = savedProjects.find((p: Project) => p.id === projectId);
      
      const savedAllClaims = JSON.parse(localStorage.getItem(`claims_${projectId}`) || '[]');
      const claim = savedAllClaims.find((c: Claim) => c.id === claimId);

      const companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');
      const variations = JSON.parse(localStorage.getItem(`variations_${projectId}`) || '[]');
      const rfis = JSON.parse(localStorage.getItem(`rfis_${projectId}`) || '[]');
      const eots = JSON.parse(localStorage.getItem(`eots_${projectId}`) || '[]');
      const schedule = JSON.parse(localStorage.getItem(`schedule_${projectId}`) || '[]');
      const sovItems = JSON.parse(localStorage.getItem(`sov_${projectId}`) || '[]');

      if (project && claim) {
        setReportData({ project, claim, companySettings, variations, rfis, eots, schedule, sovItems, allClaims: savedAllClaims });
      }
    } catch (e) {
      console.error("Failed to load data for report", e);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, claimId]);


 const generatePdf = useCallback(async () => {
    if (!reportRef.current || !reportData) {
        setStatus('Report element not found. Cannot generate PDF.');
        return;
    };
    setIsGenerating(true);
    setStatus('Generating PDF...');

    try {
        const canvas = await html2canvas(reportRef.current, {
            scale: 2, // Higher scale for better quality
            useCORS: true, // Allow loading cross-origin images
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.98); // Use JPEG for smaller file size
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4',
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = canvas.width;
        const imgHeight = canvas.height;
        const ratio = imgWidth / imgHeight;
        
        let canvasPdfHeight = pdfWidth / ratio;
        let totalPdfHeight = canvasPdfHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, canvasPdfHeight);
        totalPdfHeight -= pdfHeight;

        while (totalPdfHeight > 0) {
            position -= pdfHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, canvasPdfHeight);
            totalPdfHeight -= pdfHeight;
        }

        setStatus('Saving PDF...');
        if(reportData.project.name && reportData.claim.claimNo) {
          pdf.save(`Claim-Report-${reportData.project.name}-PC${String(reportData.claim.claimNo).padStart(2, '0')}.pdf`);
        }
        setStatus('PDF saved successfully.');
        setIsGenerating(false);

    } catch (error) {
        console.error("Error generating PDF:", error);
        setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
        setIsGenerating(false);
    }
  }, [reportData]);

  if (isLoading) {
    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-gray-800">
            <Loader2 className="mb-4 h-12 w-12 animate-spin" />
            <h1 className="text-xl font-bold">Loading Report Data...</h1>
        </div>
    )
  }

  if (!reportData) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-100 text-destructive">
            <div className='bg-white p-8 rounded-lg shadow-md text-center'>
              <h1 className="text-xl font-bold">Error: Could not load data for the report.</h1>
              <p className='text-muted-foreground mt-2'>Please close this window and try generating the report again.</p>
            </div>
        </div>
      )
  }

  return (
    <div className='bg-gray-100'>
      {isGenerating && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/50 text-white">
          <Loader2 className="mb-4 h-12 w-12 animate-spin" />
          <h1 className="text-xl font-bold">Generating Your Report</h1>
          <p className="mt-2 text-sm">{status}</p>
        </div>
      )}
      <header className='sticky top-0 z-40 bg-white p-4 shadow-md flex justify-between items-center'>
         <h1 className='text-lg font-semibold'>Report Preview</h1>
         <Button onClick={generatePdf} disabled={isGenerating}>
            {isGenerating ? 'Please wait...' : 'Download PDF'}
        </Button>
      </header>
      <main className="flex justify-center p-4">
        <div className="bg-white shadow-lg" style={{ width: '210mm' }}>
          <div ref={reportRef}>
            <ClaimReport {...reportData} />
          </div>
        </div>
      </main>
    </div>
  );
}
