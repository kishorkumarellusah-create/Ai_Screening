
export interface JobDescription {
  id: string;
  title: string;
  department: string;
  content: string;
  requirements: string[];
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  resumeText: string;
  appliedDate: string;
  status: 'Pending' | 'Shortlisted' | 'Rejected' | 'Interviewed';
  score?: number;
  aiAnalysis?: AIAnalysis;
}

export interface AIAnalysis {
  fitScore: number;
  reasoning: string;
  pros: string[];
  cons: string[];
  interviewQuestions: string[];
  skillsMatched: string[];
}

export interface DashboardStats {
  totalCandidates: number;
  avgScore: number;
  shortlistedCount: number;
  pendingReviews: number;
}
