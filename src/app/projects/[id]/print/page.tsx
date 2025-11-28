
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Loader2, Download } from 'lucide-react';
import { ClaimReport } from '@/components/reports/claim-report';
import { Button } from '@/components/ui/button';
import type {
  Project,
  Claim,
  Variation,
  RequestForInformation,
  ExtensionOfTime,
  ScheduleItem,
  SovItem,
} from '@/lib/types';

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
  const [status, setStatus] = useState('Initializing report...');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    // This effect runs once on component mount to get data from the URL fragment
    try {
      const hash = window.location.hash;
      if (!hash.startsWith('#data=')) {
        throw new Error('No data found in URL fragment.');
      }
      
      const encodedData = hash.substring('#data='.length);
      const dataString = atob(encodedData); // Decode Base64
      const data = JSON.parse(dataString);
      
      if (!data.project || !data.claim) {
          throw new Error('Decoded data is missing essential properties.');
      }

      setReportData(data);
      setStatus('Previewing Report');
    } catch (error) {
      console.error('Error loading data from URL fragment:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      setStatus(`Error: ${errorMessage}`);
    }
  }, []);

  const generatePdf = useCallback(async () => {
    if (!reportRef.current || !reportData) {
      setStatus('Waiting for report content...');
      return;
    }

    setIsGenerating(true);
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

      let heightLeft = canvasHeight * (pdfWidth / canvasWidth);
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pageImageHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pageImageHeight);
        heightLeft -= pdfHeight;
      }
      
      pdf.save(
        `Claim-Report-${reportData.project.name}-PC${String(
          reportData.claim.claimNo
        ).padStart(2, '0')}.pdf`
      );
      
      setStatus('Download Complete');
      setIsGenerating(false);
      
      // Close the window after a short delay
      setTimeout(() => window.close(), 1000);

    } catch (error) {
      console.error('Error generating PDF:', error);
      setStatus(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      );
      setIsGenerating(false);
    }
  }, [reportData]);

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
    <div className="bg-gray-100">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between bg-white px-4 shadow-md print:hidden">
        <h1 className="text-lg font-semibold">{status}</h1>
        <Button onClick={generatePdf} disabled={isGenerating}>
          {isGenerating ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {isGenerating ? 'Generating...' : 'Download PDF'}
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
