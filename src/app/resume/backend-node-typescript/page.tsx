import { ResumeView } from '../../../components/ResumeView';
import { backendNodeTypescriptDocument } from '../../../data/current-cv/resume-document';
import { resumeBuilderData } from '../../../data/current-cv/resume-builder-data';
import { buildResumeDocumentFromConfiguration } from '../../../domain/resume-builder';
import { ResumeDocumentSchema } from '../../../domain/schemas';

export default function BackendNodeTypescriptResumePage({ searchParams }: { searchParams?: { config?: string } }) {
  let document = backendNodeTypescriptDocument;
  let configuration;
  if (searchParams?.config) {
    try {
      const built = buildResumeDocumentFromConfiguration(JSON.parse(decodeURIComponent(searchParams.config)), resumeBuilderData);
      document = ResumeDocumentSchema.parse(built.document);
      configuration = built.configuration;
    } catch {
      document = backendNodeTypescriptDocument;
    }
  }
  return <main className="resume-shell"><ResumeView document={document} showControls={false} pdfConfiguration={configuration} /></main>;
}
