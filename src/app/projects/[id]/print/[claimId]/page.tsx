'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Loader2, Download, ArrowLeft } from 'lucide-react';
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

import { useProjects } from '@/hooks/use-projects';
import { useClaims } from '@/hooks/use-claims';
import { useVariations } from '@/hooks/use-variations';
import { useRfi } from '@/hooks/use-rfi';
import { useEot } from '@/hooks/use-eot';
import { useSchedule } from '@/hooks/use-schedule';
import { useSov } from '@/hooks/use-sov';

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

function ReportGenerator({
  projectId,
  claimId,
  onDataLoaded,
}: {
  projectId: string;
  claimId: string;
  onDataLoaded: (data: ReportData) => void;
}) {
  const { projects, isLoading: projectsLoading } = useProjects();
  const { claims, isLoading: claimsLoading } = useClaims(projectId);
  const { variations, isLoading: variationsLoading } = useVariations(projectId);
  const { rfis, isLoading: rfisLoading } = useRfi(projectId);
  const { eots, isLoading: eotsLoading } = useEot(projectId);
  const { tasks, isLoading: scheduleLoading } = useSchedule(projectId);
  const { sovItems, isLoading: sovLoading } = useSov(projectId);

  const isLoading =
    projectsLoading ||
    claimsLoading ||
    variationsLoading ||
    rfisLoading ||
    eotsLoading ||
    scheduleLoading ||
    sovLoading;

  useEffect(() => {
    if (isLoading) return;

    const project = projects.find((p) => p.id === projectId);
    const claim = claims.find((c) => c.id === claimId);
    
    if (project && claim) {
       const companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');

        onDataLoaded({
            project,
            claim,
            companySettings,
            variations,
            rfis,
            eots,
            schedule: tasks,
            sovItems,
            allClaims: claims,
        });
    }

  }, [isLoading, projectId, claimId, projects, claims, variations, rfis, eots, tasks, sovItems, onDataLoaded]);

  return null; // This component doesn't render anything itself
}

export default function PrintReportPage() {
  const reportRef = useRef<HTMLDivElement>(null);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [status, setStatus] = useState('Loading report data...');
  const [isGenerating, setIsGenerating] = useState(false);
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const claimId = params.claimId as string;

  const handleDataLoaded = useCallback((data: ReportData) => {
    setReportData(data);
    setStatus('Previewing Report');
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
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      setStatus(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
        setIsGenerating(false);
    }
  }, [reportData]);

  if (!projectId || !claimId) {
    notFound();
  }

  if (!reportData) {
    return (
      <>
        <ReportGenerator projectId={projectId} claimId={claimId} onDataLoaded={handleDataLoaded} />
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-gray-800">
          <Loader2 className="mb-4 h-12 w-12 animate-spin" />
          <h1 className="text-xl font-bold">Preparing Report...</h1>
          <p>{status}</p>
        </div>
      </>
    );
  }

  return (
    <div className="bg-gray-100">
      <header className="sticky top-0 z-50 flex h-16 items-center justify-between bg-white px-4 shadow-md print:hidden">
        <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Claims
        </Button>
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