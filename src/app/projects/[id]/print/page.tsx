'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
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
  const [status, setStatus] = useState('Loading report data...');
  const [isLoading, setIsLoading] = useState(true);

  const searchParams = useSearchParams();
  const claimId = searchParams.get('claimId');
  const projectId =
    typeof window !== 'undefined'
      ? window.location.pathname.split('/')[2]
      : '';

  useEffect(() => {
    if (!claimId || !projectId) {
      setStatus('Error: Missing Claim ID or Project ID.');
      setIsLoading(false);
      return;
    }

    const maxRetries = 20; // 20 * 100ms = 2 seconds total
    let attempt = 0;

    const tryLoadData = () => {
      try {
        const projectJSON = localStorage.getItem('projects');
        const allClaimsJSON = localStorage.getItem(`claims_${projectId}`);

        if (!projectJSON || !allClaimsJSON) {
          throw new Error('Data not yet available in localStorage.');
        }

        const project = JSON.parse(projectJSON).find(
          (p: Project) => p.id === projectId
        );
        const allClaims = JSON.parse(allClaimsJSON);
        const claim = allClaims.find((c: Claim) => c.id === claimId);

        if (!project || !claim) {
          throw new Error('Could not find specific project or claim in data.');
        }

        // If we get here, data is valid. Load everything.
        const companySettings = JSON.parse(
          localStorage.getItem('companySettings') || '{}'
        );
        const variations = JSON.parse(
          localStorage.getItem(`variations_${projectId}`) || '[]'
        );
        const rfis = JSON.parse(
          localStorage.getItem(`rfis_${projectId}`) || '[]'
        );
        const eots = JSON.parse(
          localStorage.getItem(`eots_${projectId}`) || '[]'
        );
        const schedule = JSON.parse(
          localStorage.getItem(`schedule_${projectId}`) || '[]'
        );
        const sovItems = JSON.parse(
          localStorage.getItem(`sov_${projectId}`) || '[]'
        );

        setReportData({
          project,
          claim,
          companySettings,
          variations,
          rfis,
          eots,
          schedule,
          sovItems,
          allClaims,
        });
        setIsLoading(false);
      } catch (error) {
        attempt++;
        if (attempt < maxRetries) {
          setTimeout(tryLoadData, 100); // Retry after 100ms
        } else {
          console.error('Failed to load data after multiple retries:', error);
          setStatus('Error: Could not load data for the report.');
          setIsLoading(false);
        }
      }
    };

    tryLoadData();
  }, [claimId, projectId]);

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

      setStatus('Saving PDF...');
      if (reportData.project.name && reportData.claim.claimNo) {
        pdf.save(
          `Claim-Report-${reportData.project.name}-PC${String(
            reportData.claim.claimNo
          ).padStart(2, '0')}.pdf`
        );
      }
      setStatus('Download Complete');
    } catch (error) {
      console.error('Error generating PDF:', error);
      setStatus(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }, [reportData]);

  if (isLoading || !reportData) {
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
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between bg-white px-4 shadow-md">
        <h1 className="text-lg font-semibold">Report Preview</h1>
        <Button onClick={generatePdf} disabled={status === 'Generating PDF...'}>
          {status === 'Generating PDF...' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-2 h-4 w-4" />
          )}
          {status === 'Generating PDF...' ? 'Generating...' : 'Download PDF'}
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
