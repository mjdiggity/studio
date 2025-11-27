'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useParams } from 'next/navigation';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

import ContractPage from '../page';
import ClaimsPage from '../claims/page';
import VariationsPage from '../variations/page';
import SchedulePage from '../schedule/page';
import RequestsPage from '../requests/page';

const ReportSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div className="p-8 break-after-page">
    <h1 className="text-2xl font-bold mb-4 border-b pb-2">{title}</h1>
    {children}
  </div>
);

export default function PrintReportPage() {
  const { id: projectId } = useParams();
  const searchParams = useSearchParams();
  const claimId = searchParams.get('claimId');
  const [status, setStatus] = useState('Initializing...');
  const [isGenerating, setIsGenerating] = useState(false);
  const sectionsRef = useRef<HTMLDivElement>(null);

  const generatePdf = async () => {
    if (!sectionsRef.current) return;
    setIsGenerating(true);
    setStatus('Generating PDF from snapshots...');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const sections = sectionsRef.current.querySelectorAll(
      '.report-page-section'
    ) as NodeListOf<HTMLElement>;
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < sections.length; i++) {
      setStatus(`Capturing section ${i + 1} of ${sections.length}...`);
      const section = sections[i];
      const canvas = await html2canvas(section, {
        scale: 2,
        useCORS: true,
        logging: true,
        allowTaint: true,
      });

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = imgWidth / imgHeight;
      const imgPdfWidth = pdfWidth - 20; // with margin
      const imgPdfHeight = imgPdfWidth / ratio;

      if (i > 0) {
        pdf.addPage();
      }
      pdf.addImage(imgData, 'PNG', 10, 10, imgPdfWidth, imgPdfHeight);
    }
    
    setStatus('Saving PDF...');
    pdf.save(`Project-Report-${projectId}.pdf`);
    setIsGenerating(false);

    // Notify parent window and close
    window.opener?.postMessage('pdf-generation-complete', '*');
    window.close();
  };

  useEffect(() => {
    // Automatically start generation a bit after the page loads to ensure rendering
    const timer = setTimeout(() => {
        generatePdf();
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  if (!projectId || !claimId) {
    return <div>Missing project or claim information.</div>;
  }

  return (
    <div>
      {/* This is the overlay shown to the user */}
      <div className="fixed inset-0 bg-black/50 z-50 flex flex-col items-center justify-center text-white">
        <Loader2 className="h-12 w-12 animate-spin mb-4" />
        <h1 className="text-xl font-bold">Generating Report</h1>
        <p>{status}</p>
        <Button onClick={generatePdf} disabled={isGenerating} className="mt-4">
            {isGenerating ? 'Generating...' : 'Start Generation'}
        </Button>
      </div>

      {/* This is the hidden content that will be screenshotted */}
      <div
        ref={sectionsRef}
        className="absolute left-[-9999px] top-0 bg-white text-black"
        style={{ width: '210mm', minHeight: '297mm' }}
      >
        <div id="contract" className="report-page-section">
          <ReportSection title="Contract Summary">
            <ContractPage />
          </ReportSection>
        </div>
        <div id="claims" className="report-page-section">
          <ReportSection title="Claims">
            <ClaimsPage />
          </ReportSection>
        </div>
        <div id="variations" className="report-page-section">
          <ReportSection title="Variations">
            <VariationsPage />
          </ReportSection>
        </div>
        <div id="schedule" className="report-page-section">
          <ReportSection title="Schedule">
            <SchedulePage />
          </ReportSection>
        </div>
        <div id="requests" className="report-page-section">
          <ReportSection title="Requests (RFI/EOT)">
            <RequestsPage />
          </ReportSection>
        </div>
      </div>
    </div>
  );
}