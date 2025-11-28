'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Loader2 } from 'lucide-react';
import { ClaimReport } from '@/components/reports/claim-report';
import type { Project, Claim, Variation, RequestForInformation, ExtensionOfTime, ScheduleItem, SovItem } from '@/lib/types';


type ReportData = {
  project: Project;
  claim: Claim;
  companySettings: any;
  variations: Variation[];
  rfis: RequestForInformation[];
  eots: ExtensionOfTime[];
  schedule: ScheduleItem[];
  sovItems: SovItem[];
  allClaims: Claim[];
};

export default function PrintReportPage() {
  const reportRef = useRef<HTMLDivElement>(null);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [status, setStatus] = useState('Initializing...');

  const generatePdf = useCallback(async () => {
    if (!reportRef.current || !reportData) {
      setStatus('Waiting for report content...');
      return;
    }
    
    setStatus('Generating PDF...');

    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const ratio = canvasWidth / canvasHeight;
      const pageImageHeight = pdfWidth / ratio;
      
      let heightLeft = canvasHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfWidth / ratio);
      heightLeft -= (pdfHeight * canvasWidth) / pdfWidth;


      while (heightLeft > 0) {
        position -= pageImageHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pdfWidth/ratio);
        heightLeft -= (pdfHeight * canvasWidth) / pdfWidth;
      }
      
      setStatus('Saving PDF...');
      if (reportData.project.name && reportData.claim.claimNo) {
        pdf.save(
          `Claim-Report-${reportData.project.name}-PC${String(
            reportData.claim.claimNo
          ).padStart(2, '0')}.pdf`
        );
      }
      setStatus('PDF saved successfully.');
    } catch (error) {
      console.error('Error generating PDF:', error);
      setStatus(`Error: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
        if(window.opener) {
            window.opener.postMessage('pdf-generation-complete', '*');
        }
        setTimeout(() => window.close(), 500);
    }
  }, [reportData]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
        // Basic security check
        if (!event.source) return;
        setReportData(event.data);
    };

    window.addEventListener('message', handleMessage);

    // Announce readiness to the parent window
    if (window.opener) {
      window.opener.postMessage('ready-for-data', '*');
    }

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  useEffect(() => {
    if (reportData) {
      // Small delay to ensure the DOM is fully updated with the new reportData
      setTimeout(() => {
        generatePdf();
      }, 1000);
    }
  }, [reportData, generatePdf]);

  if (!reportData) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-gray-800">
        <Loader2 className="mb-4 h-12 w-12 animate-spin" />
        <h1 className="text-xl font-bold">Preparing Report...</h1>
        <p>{status}</p>
      </div>
    );
  }

  return (
    <div className='bg-gray-100'>
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/50 text-white">
          <Loader2 className="mb-4 h-12 w-12 animate-spin" />
          <h1 className="text-xl font-bold">Generating Your Report</h1>
          <p className="mt-2 text-sm">{status}</p>
      </div>
      <main className="flex justify-center p-4 opacity-0">
        <div className="bg-white shadow-lg" style={{ width: '210mm' }}>
          <div ref={reportRef}>
            <ClaimReport {...reportData} />
          </div>
        </div>
      </main>
    </div>
  );
}
