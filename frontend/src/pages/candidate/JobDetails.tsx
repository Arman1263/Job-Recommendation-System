
import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import ArrowBackOutlined from "@mui/icons-material/ArrowBackOutlined";
import LocationOnOutlined from "@mui/icons-material/LocationOnOutlined";
import WorkOutlineOutlined from "@mui/icons-material/WorkOutlineOutlined";
import CheckOutlined from "@mui/icons-material/CheckOutlined";

import { getJobById, getSavedJobs, saveJob, unsaveJob, type Job } from "../../services/jobService";
import {
  applyForJob,
  getMyApplications,
} from "../../services/applicationService";
import { generateMatch } from "../../services/matchingService";
import {
  getResumes,
  uploadResume,
  type Resume,
} from "../../services/profileService";

function JobDetails() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [hasApplied, setHasApplied] = useState(false);
  const [checkingApplication, setCheckingApplication] = useState(true);
  const [applying, setApplying] = useState(false);

  const [applicationMessage, setApplicationMessage] = useState("");
  const [applicationError, setApplicationError] = useState("");
  const [saved, setSaved] = useState(false);
  const [matching, setMatching] = useState(false);
  const [matchMessage, setMatchMessage] = useState("");
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [resumeMessage, setResumeMessage] = useState("");

  useEffect(() => {
    const fetchJob = async () => {
      if (!jobId) {
        setError("Invalid job ID.");
        setLoading(false);
        setCheckingApplication(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getJobById(jobId);
        setJob(data);
      } catch {
        setError("Unable to load this job. It may no longer be available.");
      } finally {
        setLoading(false);
      }
    };

    void fetchJob();
  }, [jobId]);

  // Check whether the candidate has already applied.
  useEffect(() => {
    const checkApplication = async () => {
      if (!jobId) {
        setCheckingApplication(false);
        return;
      }

      try {
        setCheckingApplication(true);

        const applications = await getMyApplications();

        const existingApplication = applications.some(
          (application) => application.job_id === jobId
        );

        setHasApplied(existingApplication);
      } catch {
        setApplicationError(
          "Unable to verify your application status. Please try again."
        );
      } finally {
        setCheckingApplication(false);
      }
    };

    void checkApplication();
  }, [jobId]);

  useEffect(() => {
    if (!jobId) return;
    getSavedJobs()
      .then((jobs) => setSaved(jobs.some((savedJob) => savedJob.id === jobId)))
      .catch(() => undefined);
  }, [jobId]);

  useEffect(() => {
    getResumes()
      .then((items) => {
        setResumes(items);
        const active = items.find((item) => item.is_active);
        setSelectedResumeId((active || items[0])?.id || "");
      })
      .catch(() => setApplicationError("Unable to load your resumes."))
      .finally(() => setLoadingResumes(false));
  }, []);

  const handleResumeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = file.name.toLowerCase().split(".").pop();
    if (!["pdf", "docx"].includes(extension || "")) {
      setApplicationError("Only PDF and DOCX resume files are supported.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setApplicationError("Resume files must not exceed 5 MB.");
      event.target.value = "";
      return;
    }
    if (file.size === 0) {
      setApplicationError("Resume file cannot be empty.");
      event.target.value = "";
      return;
    }

    setUploadingResume(true);
    setUploadProgress(0);
    setResumeMessage("");
    setApplicationError("");
    try {
      const uploaded = await uploadResume(file, setUploadProgress);
      const refreshed = await getResumes();
      setResumes(refreshed);
      setSelectedResumeId(uploaded.resume_id);
      setResumeMessage(`${uploaded.file_name} uploaded and selected.`);
    } catch (error: unknown) {
      setApplicationError(
        axios.isAxiosError(error)
          ? String(error.response?.data?.detail || "Resume upload failed.")
          : "Resume upload failed."
      );
    } finally {
      setUploadingResume(false);
      event.target.value = "";
    }
  };

  const handleSavedToggle = async () => {
    if (!jobId) return;
    try {
      if (saved) await unsaveJob(jobId);
      else await saveJob(jobId);
      setSaved((current) => !current);
    } catch {
      setApplicationError("Unable to update saved jobs.");
    }
  };

  const handleMatch = async () => {
    if (!jobId || matching) return;
    setMatching(true);
    setMatchMessage("");
    setApplicationError("");
    try {
      const match = await generateMatch(jobId, selectedResumeId || undefined) as { matching_score: number };
      setMatchMessage(`Match score: ${Number(match.matching_score).toFixed(1)}%`);
    } catch (error: unknown) {
      setApplicationError(
        axios.isAxiosError(error)
          ? String(error.response?.data?.detail || "Unable to generate match.")
          : "Unable to generate match."
      );
    } finally {
      setMatching(false);
    }
  };

  // Submit application.
  const handleApply = async () => {
    if (!jobId || applying || hasApplied) return;

    setApplying(true);
    setApplicationError("");
    setApplicationMessage("");

    try {
      await applyForJob(jobId, selectedResumeId || undefined);

      setHasApplied(true);
      setApplicationMessage(
        "Your application has been submitted successfully!"
      );
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const statusCode = error.response?.status;

        if (statusCode === 400) {
          setApplicationError(
            "Please upload an active resume before applying."
          );
        } else if (statusCode === 409) {
          setHasApplied(true);
          setApplicationError(
            "You have already applied for this job."
          );
        } else if (statusCode === 404) {
          setApplicationError(
            "This job is no longer available."
          );
        } else {
          setApplicationError(
            error.response?.data?.detail ||
              "Unable to submit your application. Please try again."
          );
        }
      } else {
        setApplicationError(
          "An unexpected error occurred. Please try again."
        );
      }
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !job) {
    return (
      <Container maxWidth="md" sx={{ py: 5 }}>
        <Alert severity="error">{error || "Job not found."}</Alert>

        <Button
          startIcon={<ArrowBackOutlined />}
          sx={{ mt: 3 }}
          onClick={() => navigate("/candidate/jobs")}
        >
          Back to Jobs
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Button
        startIcon={<ArrowBackOutlined />}
        onClick={() => navigate("/candidate/jobs")}
        sx={{ mb: 3 }}
      >
        Back to Jobs
      </Button>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 4 },
          border: "1px solid #E2E8F0",
          borderRadius: 3,
        }}
      >
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {job.title}
          </Typography>

          <Typography variant="h6" color="text.secondary">
            {job.company_name}
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            sx={{ flexWrap: "wrap", gap: 1 }}
          >
            <Chip
              icon={<LocationOnOutlined />}
              label={job.location || "Location not specified"}
              variant="outlined"
            />

            <Chip
              icon={<WorkOutlineOutlined />}
              label={job.employment_type || "Employment type not specified"}
              variant="outlined"
            />

            <Chip
              label={
                job.experience_required === null
                  ? "Experience not specified"
                  : `${job.experience_required} years experience`
              }
              variant="outlined"
            />
          </Stack>

          <Typography variant="caption" color="text.secondary">
            Posted on {new Date(job.created_at).toLocaleDateString()}
          </Typography>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
          Job Description
        </Typography>

        <Typography
          color="text.secondary"
          sx={{ whiteSpace: "pre-line", lineHeight: 1.8 }}
        >
          {job.description}
        </Typography>

        <Divider sx={{ my: 3 }} />

        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
          Required Skills
        </Typography>

        {job.required_skills?.length ? (
          <Stack
            direction="row"
            spacing={1}
            sx={{ flexWrap: "wrap", gap: 1 }}
          >
            {job.required_skills.map((skill) => (
              <Chip key={skill} label={skill} color="primary" />
            ))}
          </Stack>
        ) : (
          <Typography color="text.secondary">
            No specific skills listed.
          </Typography>
        )}

        <Divider sx={{ my: 3 }} />

        {/* Application Feedback */}
        {applicationMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {applicationMessage}
          </Alert>
        )}

        {applicationError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {applicationError}
          </Alert>
        )}

        {matchMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {matchMessage}
          </Alert>
        )}

        {resumeMessage && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {resumeMessage}
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2.5, mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            Resume for this application
          </Typography>

          {loadingResumes ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <CircularProgress size={20} />
              <Typography color="text.secondary">Loading resumes...</Typography>
            </Box>
          ) : resumes.length > 0 ? (
            <TextField
              select
              fullWidth
              label="Select Resume"
              value={selectedResumeId}
              onChange={(event) => setSelectedResumeId(event.target.value)}
              disabled={uploadingResume || hasApplied}
            >
              {resumes.map((resume) => (
                <MenuItem key={resume.id} value={resume.id}>
                  {resume.file_name}{resume.is_active ? " (Active)" : ""}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <Alert severity="info" sx={{ mb: 1 }}>
              No resume has been uploaded yet. Upload one before applying.
            </Alert>
          )}

          {selectedResumeId && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Selected: {resumes.find((resume) => resume.id === selectedResumeId)?.file_name || "Resume"}
            </Typography>
          )}

          {uploadingResume && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                Uploading resume... {uploadProgress}%
              </Typography>
              <LinearProgress variant="determinate" value={uploadProgress} />
            </Box>
          )}

          <Button
            component="label"
            variant="outlined"
            sx={{ mt: 2 }}
            disabled={uploadingResume || hasApplied}
          >
            {resumes.length > 0 ? "Replace or Upload Another" : "Upload Resume"}
            <input
              hidden
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(event) => void handleResumeUpload(event)}
            />
          </Button>
        </Paper>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mb: 2 }}>
          <Button variant="outlined" onClick={() => void handleSavedToggle()}>
            {saved ? "Remove Saved Job" : "Save Job"}
          </Button>
          <Button variant="outlined" disabled={matching} onClick={() => void handleMatch()}>
            {matching ? "Calculating Match..." : "Generate AI Match"}
          </Button>
        </Stack>

        {/* Apply Button */}
        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={
            hasApplied ? <CheckOutlined  /> : undefined
          }
          disabled={
            applying ||
            checkingApplication ||
            hasApplied ||
            loadingResumes ||
            !selectedResumeId ||
            uploadingResume
          }
          onClick={handleApply}
        >
          {checkingApplication
            ? "Checking Application..."
            : applying
              ? "Submitting Application..."
              : hasApplied
                ? "Already Applied"
                : "Apply Now"}
        </Button>
      </Paper>
    </Container>
  );
}

export default JobDetails;
