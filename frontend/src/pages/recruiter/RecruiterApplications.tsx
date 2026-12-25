import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Chip, Container, MenuItem, Stack, TextField, Typography } from "@mui/material";
import {
  getReceivedApplications,
  updateApplicationStatus,
  downloadApplicationResume,
  type ApplicationStatus,
  type RecruiterApplication,
} from "../../services/applicationService";

const statusOptions: ApplicationStatus[] = ["submitted", "reviewing", "shortlisted", "interview", "accepted", "rejected"];

function RecruiterApplications() {
  const [applications, setApplications] = useState<RecruiterApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setApplications(await getReceivedApplications()); setError(""); }
    catch { setError("Unable to load applications."); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const updateStatus = async (id: string, status: ApplicationStatus) => {
    setBusy(id);
    try {
      await updateApplicationStatus(id, status);
      await load();
    } catch { setError("Unable to update application status."); }
    finally { setBusy(null); }
  };

  const visible = applications.filter((app) => !filter || app.status === filter);

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>Applications</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Review candidates and manage hiring progress.</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TextField select label="Filter Status" value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ mb: 3, minWidth: 220 }}>
        <MenuItem value="">All statuses</MenuItem>
        {statusOptions.map((status) => <MenuItem key={status} value={status}>{status}</MenuItem>)}
      </TextField>
      {loading ? <Typography>Loading applications...</Typography> : visible.length === 0 ? (
        <Alert severity="info">No applications match this view.</Alert>
      ) : (
        <Stack spacing={2}>
          {visible.map((app) => (
            <Card key={app.id} variant="outlined">
              <CardContent sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{app.candidate_name}</Typography>
                  <Typography color="text.secondary">{app.candidate_email}</Typography>
                  <Typography sx={{ mt: 1 }}>{app.job_title} · {app.company_name}</Typography>
                  <Typography variant="body2" color="text.secondary">Applied {new Date(app.applied_at).toLocaleDateString()}</Typography>
                  {app.matching_score !== null && <Chip label={`${app.matching_score.toFixed(1)}% match`} color="primary" size="small" sx={{ mt: 1 }} />}
                  {app.resume_id && app.resume_file_name && (
                    <Button
                      variant="text"
                      size="small"
                      sx={{ display: "block", px: 0, mt: 0.5 }}
                      onClick={() => void downloadApplicationResume(app.id, app.resume_file_name!)}
                    >
                      Download Resume: {app.resume_file_name}
                    </Button>
                  )}
                </Box>
                <TextField
                  select
                  size="small"
                  label="Status"
                  value={app.status}
                  disabled={busy === app.id}
                  onChange={(e) => void updateStatus(app.id, e.target.value as ApplicationStatus)}
                  sx={{ minWidth: 150 }}
                >
                  {statusOptions.map((status) => <MenuItem key={status} value={status}>{status}</MenuItem>)}
                </TextField>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}

export default RecruiterApplications;
