
import React, { useState, useEffect, useCallback } from 'react';
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  Settings, 
  Plus, 
  Search, 
  Bell, 
  LogOut,
  Upload,
  Brain,
  Mail,
  X,
  Check,
  Send
} from 'lucide-react';
import { Candidate, JobDescription, AIAnalysis, DashboardStats } from './types';
import { evaluateCandidate, triggerEmail } from './services/geminiService';
import Dashboard from './components/Dashboard';
import CandidateList from './components/CandidateList';

const MOCK_JD: JobDescription = {
  id: 'jd-1',
  title: 'Senior Frontend Engineer',
  department: 'Product Engineering',
  content: 'We are looking for an experienced React developer with TypeScript expertise...',
  requirements: ['React 18+', 'TypeScript', 'Tailwind CSS', 'Next.js'],
  createdAt: new Date().toISOString()
};

const MOCK_CANDIDATES: Candidate[] = [
  { 
    id: 'c1', 
    name: 'Sarah Connor', 
    email: 'sarah@resistance.net', 
    resumeText: 'Experienced React dev with 5 years in Next.js and Tailwind. Strong UI/UX focus...', 
    status: 'Pending', 
    appliedDate: '2024-03-20' 
  },
  { 
    id: 'c2', 
    name: 'James Smith', 
    email: 'js@devmail.com', 
    resumeText: 'Fullstack developer, Node.js and some frontend experience. Learning React recently.', 
    status: 'Pending', 
    appliedDate: '2024-03-21' 
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'jobs' | 'candidates'>('dashboard');
  const [jobs, setJobs] = useState<JobDescription[]>([MOCK_JD]);
  const [candidates, setCandidates] = useState<Candidate[]>(MOCK_CANDIDATES);
  const [selectedJobId, setSelectedJobId] = useState<string>(MOCK_JD.id);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState<Candidate | null>(null);
  const [showEmailModal, setShowEmailModal] = useState<Candidate | null>(null);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const stats: DashboardStats = {
    totalCandidates: candidates.length,
    avgScore: candidates.filter(c => c.score).length > 0 
      ? candidates.reduce((acc, curr) => acc + (curr.score || 0), 0) / candidates.filter(c => c.score).length 
      : 0,
    shortlistedCount: candidates.filter(c => c.status === 'Shortlisted').length,
    pendingReviews: candidates.filter(c => c.status === 'Pending').length
  };

  const handleAnalyze = async (candidateId: string) => {
    const candidate = candidates.find(c => c.id === candidateId);
    const job = jobs.find(j => j.id === selectedJobId);
    
    if (!candidate || !job) return;
    
    if (candidate.aiAnalysis) {
      setShowAnalysisModal(candidate);
      return;
    }

    setAnalyzingId(candidateId);
    try {
      const analysis = await evaluateCandidate(job.content, candidate.resumeText);
      setCandidates(prev => prev.map(c => 
        c.id === candidateId ? { ...c, aiAnalysis: analysis, score: analysis.fitScore } : c
      ));
      setShowAnalysisModal({ ...candidate, aiAnalysis: analysis, score: analysis.fitScore });
      setNotification({ message: `AI evaluation complete for ${candidate.name}`, type: 'success' });
    } catch (err) {
      console.error("Analysis Error:", err);
      setNotification({ message: 'Error running AI analysis. Please check your internet connection and API key.', type: 'error' });
    } finally {
      setAnalyzingId(null);
    }
  };

  const updateCandidateStatus = (id: string, status: Candidate['status']) => {
    setCandidates(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    setNotification({ message: `Candidate ${status.toLowerCase()}`, type: 'success' });
  };

  const handleSendEmailFinal = async () => {
    if (!showEmailModal) return;
    try {
      await triggerEmail(showEmailModal.email, showEmailModal.name, MOCK_JD.title);
      setShowEmailModal(null);
      setNotification({ message: 'Email invitation triggered successfully!', type: 'success'});
    } catch (err) {
      setNotification({ message: 'Failed to send email.', type: 'error'});
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const newCandidate: Candidate = {
        id: `c${Date.now()}`,
        name: file.name.split('.')[0].replace(/_/g, ' '),
        email: `${file.name.split('.')[0].toLowerCase()}@example.com`,
        resumeText: 'Professional with background in software development, React, and agile methodologies.',
        status: 'Pending',
        appliedDate: new Date().toISOString()
      };
      setCandidates(prev => [newCandidate, ...prev]);
      setNotification({ message: "Resume uploaded successfully!", type: 'success' });
    }
  };

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
            <Brain className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">HireAI</span>
        </div>
        
        <nav className="flex-1 px-4 py-4 space-y-2">
          <SidebarItem 
            icon={<LayoutDashboard className="w-5 h-5" />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<Briefcase className="w-5 h-5" />} 
            label="Job Openings" 
            active={activeTab === 'jobs'} 
            onClick={() => setActiveTab('jobs')} 
          />
          <SidebarItem 
            icon={<Users className="w-5 h-5" />} 
            label="Candidates" 
            active={activeTab === 'candidates'} 
            onClick={() => setActiveTab('candidates')} 
          />
          <SidebarItem icon={<Settings className="w-5 h-5" />} label="Settings" />
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors w-full px-4 py-3">
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto flex flex-col relative">
        <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search candidates, jobs..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all outline-none"
            />
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-500 hover:bg-slate-100 rounded-full relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-[1px] bg-slate-200"></div>
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold">Admin Panel</p>
                <p className="text-xs text-slate-500">Recruitment Head</p>
              </div>
              <img src="https://picsum.photos/40/40" className="w-10 h-10 rounded-full border border-slate-200" alt="Avatar" />
            </div>
          </div>
        </header>

        <div className="p-8 space-y-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">Talent Dashboard</h1>
                  <p className="text-slate-500">Overview of your active recruitment pipeline</p>
                </div>
                <div className="flex gap-3">
                  <button className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">
                    Export Report
                  </button>
                  <label className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 cursor-pointer shadow-sm shadow-indigo-100">
                    <Plus className="w-4 h-4" />
                    New Application
                    <input type="file" className="hidden" onChange={handleFileUpload} accept=".pdf,.doc,.docx" />
                  </label>
                </div>
              </div>
              <Dashboard stats={stats} candidates={candidates} />
            </div>
          )}

          {activeTab === 'candidates' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">Candidate Management</h1>
                  <p className="text-slate-500">Active pool for <span className="font-semibold text-indigo-600">"{MOCK_JD.title}"</span></p>
                </div>
                <label className="px-4 py-2 bg-white border border-indigo-200 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Batch Resumes
                  <input type="file" className="hidden" multiple onChange={handleFileUpload} />
                </label>
              </div>
              <CandidateList 
                candidates={candidates} 
                onShortlist={(id) => updateCandidateStatus(id, 'Shortlisted')}
                onReject={(id) => updateCandidateStatus(id, 'Rejected')}
                onAnalyze={handleAnalyze}
                onSendEmail={(c) => setShowEmailModal(c)}
                analyzingId={analyzingId}
              />
            </div>
          )}

          {activeTab === 'jobs' && (
             <div className="space-y-6">
                <h1 className="text-2xl font-bold text-slate-900">Internal Job Descriptions</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {jobs.map(job => (
                    <div key={job.id} className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all group">
                      <div className="flex justify-between mb-4">
                        <h3 className="text-xl font-bold text-slate-900">{job.title}</h3>
                        <span className="text-xs font-semibold px-2 py-1 bg-indigo-50 text-indigo-600 rounded uppercase">{job.department}</span>
                      </div>
                      <p className="text-slate-600 text-sm line-clamp-3 mb-4">{job.content}</p>
                      <div className="flex flex-wrap gap-2 mb-6">
                        {job.requirements.map(req => (
                          <span key={req} className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-500">{req}</span>
                        ))}
                      </div>
                      <button className="w-full py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        Edit Description
                      </button>
                    </div>
                  ))}
                  <button className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all min-h-[250px]">
                    <Plus className="w-8 h-8 mb-2" />
                    <span className="font-semibold">Create New Role</span>
                  </button>
                </div>
             </div>
          )}
        </div>

        {notification && (
          <div className={`fixed bottom-8 right-8 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3 animate-bounce z-50 ${
            notification.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}>
            {notification.type === 'success' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
            <span className="font-medium">{notification.message}</span>
          </div>
        )}

        {showAnalysisModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-600 text-white">
                <div className="flex items-center gap-3">
                  <Brain className="w-6 h-6" />
                  <h2 className="text-xl font-bold">AI Candidate Assessment</h2>
                </div>
                <button onClick={() => setShowAnalysisModal(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-8 space-y-8">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">{showAnalysisModal.name}</h3>
                    <p className="text-slate-500">{showAnalysisModal.email}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Fit Score</p>
                    <div className="text-4xl font-black text-indigo-600">{showAnalysisModal.aiAnalysis?.fitScore}%</div>
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-100">
                  <h4 className="font-bold text-slate-800 mb-2">Executive Summary</h4>
                  <p className="text-slate-600 leading-relaxed text-sm italic">"{showAnalysisModal.aiAnalysis?.reasoning}"</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-bold text-emerald-700 flex items-center gap-2">
                      <Check className="w-4 h-4" /> Matching Skills
                    </h4>
                    <ul className="space-y-2">
                      {showAnalysisModal.aiAnalysis?.pros.map((p, i) => (
                        <li key={i} className="text-sm text-slate-600 flex gap-2">
                          <span className="text-emerald-500 font-bold">•</span> {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-3">
                    <h4 className="font-bold text-amber-700 flex items-center gap-2">
                      <X className="w-4 h-4" /> Potential Gaps
                    </h4>
                    <ul className="space-y-2">
                      {showAnalysisModal.aiAnalysis?.cons.map((c, i) => (
                        <li key={i} className="text-sm text-slate-600 flex gap-2">
                          <span className="text-amber-500 font-bold">•</span> {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-100">
                  <h4 className="font-bold text-indigo-900 mb-4 flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Suggested Interview Questions
                  </h4>
                  <div className="space-y-4">
                    {showAnalysisModal.aiAnalysis?.interviewQuestions.map((q, i) => (
                      <div key={i} className="bg-white p-3 rounded-lg border border-indigo-100 text-sm text-indigo-800 font-medium">
                        {q}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 flex gap-3">
                <button 
                  onClick={() => { updateCandidateStatus(showAnalysisModal.id, 'Shortlisted'); setShowAnalysisModal(null); }}
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                >
                  Accept & Shortlist
                </button>
                <button 
                   onClick={() => { updateCandidateStatus(showAnalysisModal.id, 'Rejected'); setShowAnalysisModal(null); }}
                   className="flex-1 py-3 bg-white border-2 border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  Reject Candidate
                </button>
              </div>
            </div>
          </div>
        )}

        {showEmailModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden">
               <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Mail className="w-5 h-5 text-indigo-600" />
                    Compose Invitation
                  </h2>
                  <button onClick={() => setShowEmailModal(null)} className="p-1 hover:bg-slate-100 rounded-lg">
                    <X className="w-6 h-6 text-slate-400" />
                  </button>
               </div>
               <div className="p-6 space-y-4">
                 <div className="space-y-1">
                   <label className="text-xs font-bold text-slate-500 uppercase">Recipient</label>
                   <input disabled value={showEmailModal.email} className="w-full bg-slate-50 p-2 rounded border border-slate-200 text-slate-600 text-sm" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-xs font-bold text-slate-500 uppercase">Subject</label>
                   <input defaultValue={`Interview Invitation: ${MOCK_JD.title} - HireAI`} className="w-full p-2 rounded border border-slate-200 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                 </div>
                 <div className="space-y-1">
                   <label className="text-xs font-bold text-slate-500 uppercase">Body</label>
                   <textarea rows={8} className="w-full p-3 rounded border border-slate-200 text-sm outline-none focus:ring-1 focus:ring-indigo-500 resize-none" defaultValue={`Hi ${showEmailModal.name.split(' ')[0]},\n\nThank you for your application for the ${MOCK_JD.title} role. \n\nOur AI-powered screening has matched your profile as a strong fit for our current needs. We'd love to invite you for a preliminary interview to discuss your experience and see how you can help us grow.\n\nPlease let us know your availability for next week.\n\nBest regards,\nHireAI Recruiting Team`} />
                 </div>
               </div>
               <div className="p-6 bg-slate-50 flex gap-3">
                 <button 
                  onClick={handleSendEmailFinal}
                  className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Send Invitation
                 </button>
               </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const SidebarItem = ({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-white hover:bg-slate-800'
    }`}
  >
    {icon}
    <span className="font-medium text-sm">{label}</span>
  </button>
);

export default App;
