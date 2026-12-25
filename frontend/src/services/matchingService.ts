import api from "./api";

export interface MatchHistory {
  match_id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  matching_score: number;
  matched_skills: string[];
  missing_skills: string[];
  recommendations: string[];
  created_at: string;
}

export interface RankedCandidate {
  match_id: string;
  candidate_id: string;
  candidate_name: string;
  candidate_email: string;
  matching_score: number;
  matched_skills: string[];
  missing_skills: string[];
  created_at: string;
}

export const getMyMatches = async (): Promise<MatchHistory[]> => {
  const response = await api.get<MatchHistory[]>("/matching/my-matches");
  return response.data;
};

export const generateMatch = async (jobId: string, resumeId?: string) => {
  const response = await api.post(`/matching/${jobId}`, null, {
    params: resumeId ? { resume_id: resumeId } : undefined,
  });
  return response.data;
};

export const getRankedCandidates = async (jobId: string): Promise<RankedCandidate[]> => {
  const response = await api.get<RankedCandidate[]>(`/matching/job/${jobId}/candidates`);
  return response.data;
};
