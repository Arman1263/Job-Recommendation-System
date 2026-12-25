import api from "./api";

export interface CandidateProfile {
  id: string;
  full_name: string;
  phone: string | null;
  location: string | null;
  headline: string | null;
  skills: string[] | null;
  experience: Array<Record<string, unknown>> | null;
  education: Array<Record<string, unknown>> | null;
  preferences: Record<string, unknown> | null;
}

export interface CandidateProfileUpdate {
  full_name?: string;
  phone?: string | null;
  location?: string | null;
  headline?: string | null;
  skills?: string[];
  experience?: Array<Record<string, unknown>>;
  education?: Array<Record<string, unknown>>;
  preferences?: Record<string, unknown>;
}

export interface Resume {
  id: string;
  file_name: string;
  is_active: boolean;
  uploaded_at: string;
}
export interface ResumeUploadResponse {
  message: string;
  resume_id: string;
  file_name: string;
  extracted_text_length: number;
}

export const getCandidateProfile = async (): Promise<CandidateProfile> => {
  const response = await api.get<CandidateProfile>("/candidates/me");
  return response.data;
};

export const updateCandidateProfile = async (
  data: CandidateProfileUpdate
): Promise<CandidateProfile> => {
  const response = await api.patch<CandidateProfile>("/candidates/me", data);
  return response.data;
};

export const getResumes = async (): Promise<Resume[]> => {
  const response = await api.get<Resume[]>("/candidates/me/resumes");
  return response.data;
};

export const uploadResume = async (
  file: File,
  onUploadProgress?: (percent: number) => void
): Promise<ResumeUploadResponse> => {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post<ResumeUploadResponse>("/resumes/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: onUploadProgress
      ? (event) => onUploadProgress(
          event.total ? Math.round((event.loaded * 100) / event.total) : 0
        )
      : undefined,
  });
  return response.data;
};

export const activateResume = async (resumeId: string): Promise<{ message: string }> => {
  const response = await api.patch<{ message: string }>(
    `/candidates/me/resumes/${resumeId}/activate`
  );
  return response.data;
};

export const deleteResume = async (resumeId: string): Promise<{ message: string }> => {
  const response = await api.delete<{ message: string }>(
    `/candidates/me/resumes/${resumeId}`
  );
  return response.data;
};

export interface RecruiterProfile {
  id: string;
  full_name: string;
  company_name: string;
  company_website: string | null;
}

export const getRecruiterProfile = async (): Promise<RecruiterProfile> => {
  const response = await api.get<RecruiterProfile>("/candidates/recruiter/me");
  return response.data;
};

export const updateRecruiterProfile = async (
  data: Partial<Omit<RecruiterProfile, "id">>
): Promise<RecruiterProfile> => {
  const response = await api.patch<RecruiterProfile>("/candidates/recruiter/me", data);
  return response.data;
};
