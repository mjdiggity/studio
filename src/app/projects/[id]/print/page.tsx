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
  
  const [status, setStatus] = useState('Initializing...');
  const [isGenerating, setIsGenerating] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  
  // State for all data required by the report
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
    if (!projectId || !claimId) return;

    try {
      // Load all data from localStorage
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
            useCORS: true, // This is crucial for external images
            allowTaint: true,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.98); // Use JPEG for smaller file size
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4',
        });
        
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const imgRatio = canvasWidth / canvasHeight;
        
        let imgHeight = pdfWidth / imgRatio;
        let heightLeft = imgHeight;
        let position = 0;
        
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
        }

        setStatus('Saving PDF...');
        if(reportData.project.name && reportData.claim.claimNo) {
          pdf.save(`Claim-Report-${reportData.project.name}-PC${String(reportData.claim.claimNo).padStart(2, '0')}.pdf`);
        }

        window.opener?.postMessage('pdf-generation-complete', '*');
        // A short delay before closing to ensure the save dialog has appeared
        setTimeout(() => window.close(), 500);

    } catch (error) {
        console.error("Error generating PDF:", error);
        setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
        setIsGenerating(false); // Stop on error
    }
  }, [reportData]);


  useEffect(() => {
    if (!isLoading && reportData) {
      // Automatically start generation a bit after the page has rendered
      const timer = setTimeout(() => {
          generatePdf();
      }, 3000); // Increased delay to ensure all assets are loaded
      return () => clearTimeout(timer);
    }
  }, [isLoading, reportData, generatePdf]);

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
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-destructive">
            <h1 className="text-xl font-bold">Error: Could not load data for the report.</h1>
            <p>Please ensure you are viewing this from a valid project.</p>
        </div>
      )
  }


  return (
    <div>
      {/* This is the overlay shown to the user */}
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/50 text-white">
        <Loader2 className="mb-4 h-12 w-12 animate-spin" />
        <h1 className="text-xl font-bold">Generating Your Report</h1>
        <p className="mt-2 text-sm">{status}</p>
        <Button onClick={generatePdf} disabled={isGenerating} className="mt-4">
            {isGenerating ? 'Please wait...' : 'Retry Generation'}
        </Button>
      </div>

      {/* This is the hidden content that will be screenshotted */}
      {/* A4 at 96 DPI is 794x1123px */}
      <div className="absolute left-[-9999px] top-0 bg-white" style={{ width: '794px' }}>
        <div ref={reportRef}>
          <ClaimReport {...reportData} />
        </div>
      </div>
    </div>
  );
}
