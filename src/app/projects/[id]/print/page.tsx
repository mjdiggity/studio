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
    try {
      const dataString = localStorage.getItem('tempReportData');
      if (!dataString) {
        throw new Error('Report data not found in storage.');
      }
      const data = JSON.parse(dataString);
      setReportData(data);
      setStatus('Previewing Report');
      // Clean up the temporary data immediately after reading it
      localStorage.removeItem('tempReportData');
    } catch (error) {
      console.error('Failed to load report data:', error);
      setStatus(
        error instanceof Error ? error.message : 'Could not load data for the report.'
      );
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
        allowTaint: true, // This can help with some cross-origin image issues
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

      let heightLeft = pageImageHeight * (canvasHeight / pageImageHeight);
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pageImageHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, pageImageHeight);
        heightLeft -= pdfHeight;
      }

      setStatus('Download Complete');
      setIsGenerating(false);
      if (reportData.project.name && reportData.claim.claimNo) {
        pdf.save(
          `Claim-Report-${reportData.project.name}-PC${String(
            reportData.claim.claimNo
          ).padStart(2, '0')}.pdf`
        );
      }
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
