import { useEffect, useState, type ChangeEvent } from "react";
import { Alert, Box, Button, Card, CardContent, Chip, Container, Stack, Typography } from "@mui/material";
import UploadOutlined from "@mui/icons-material/UploadOutlined";
import Delete from "@mui/icons-material/Delete";
import CheckCircle from "@mui/icons-material/CheckCircle";
import {
  activateResume,
  deleteResume,
  getResumes,
  uploadResume,
  type Resume,
} from "../../services/profileService";

function ResumeManagement() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setResumes(await getResumes());
      setError("");
    } catch {
      setError("Unable to load resumes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await uploadResume(file);
      setMessage("Resume uploaded successfully.");
      await load();
    } catch (err: unknown) {
      setError(err && typeof err === "object" && "response" in err ? "Upload failed. Use a valid PDF or DOCX up to 5 MB." : "Upload failed.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const activate = async (id: string) => {
    setBusy(true);
    try { await activateResume(id); setMessage("Active resume updated."); await load(); }
    catch { setError("Unable to activate resume."); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this resume?")) return;
    setBusy(true);
    try { await deleteResume(id); setMessage("Resume deleted."); await load(); }
    catch { setError("Unable to delete resume."); }
    finally { setBusy(false); }
  };

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Resumes</Typography>
          <Typography color="text.secondary">Upload and manage resumes used for matching.</Typography>
        </Box>
        <Button component="label" variant="contained" startIcon={<UploadOutlined />} disabled={busy}>
          Upload Resume
          <input hidden type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleUpload} />
        </Button>
      </Box>
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Typography>Loading resumes...</Typography> : resumes.length === 0 ? (
        <Card variant="outlined"><CardContent sx={{ textAlign: "center", py: 6 }}><Typography>No resumes uploaded yet.</Typography></CardContent></Card>
      ) : (
        <Stack spacing={2}>
          {resumes.map((resume) => (
            <Card key={resume.id} variant="outlined">
              <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                <Box>
                  <Typography sx={{ fontWeight: 600 }}>{resume.file_name}</Typography>
                  <Typography variant="body2" color="text.secondary">Uploaded {new Date(resume.uploaded_at).toLocaleDateString()}</Typography>
                  {resume.is_active && <Chip size="small" color="success" label="Active" sx={{ mt: 1 }} />}
                </Box>
                <Stack direction="row" spacing={1}>
                  {!resume.is_active && <Button startIcon={<CheckCircle />} disabled={busy} onClick={() => void activate(resume.id)}>Activate</Button>}
                  <Button color="error" startIcon={<Delete />} disabled={busy} onClick={() => void remove(resume.id)}>Delete</Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}

export default ResumeManagement;
