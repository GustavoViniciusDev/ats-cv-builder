import { ResumeView } from '../components/ResumeView';
import { backendNodeTypescriptDocument } from '../data/current-cv/resume-document';

export default function Home() {
  return <main className="resume-shell"><ResumeView document={backendNodeTypescriptDocument} /></main>;
}
