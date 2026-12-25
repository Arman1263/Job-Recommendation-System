import { useEffect, useState } from "react";
import { Alert, Box, Card, CardContent, Chip, Container, LinearProgress, Stack, Typography } from "@mui/material";
import { useParams } from "react-router-dom";
import { getRankedCandidates, type RankedCandidate } from "../../services/matchingService";

function RankedCandidates() {
  const { jobId } = useParams<{ jobId: string }>();
  const [candidates, setCandidates] = useState<RankedCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!jobId) { setError("Invalid job."); setLoading(false); return; }
    getRankedCandidates(jobId)
      .then(setCandidates)
      .catch(() => setError("Unable to rank candidates or job is not yours."))
      .finally(() => setLoading(false));
  }, [jobId]);

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>Ranked Candidates</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Candidates ranked by generated match score.</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Typography>Loading candidates...</Typography> : candidates.length === 0 ? (
        <Alert severity="info">No ranked candidates yet.</Alert>
      ) : (
        <Stack spacing={2}>
          {candidates.map((candidate) => (
            <Card key={candidate.match_id} variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
                  <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>{candidate.candidate_name}</Typography><Typography color="text.secondary">{candidate.candidate_email}</Typography></Box>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{candidate.matching_score.toFixed(1)}%</Typography>
                </Box>
                <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, candidate.matching_score))} sx={{ my: 2, height: 8, borderRadius: 5 }} />
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Matched Skills</Typography>
                <Box sx={{ mb: 1 }}>{candidate.matched_skills.map((skill) => <Chip key={skill} label={skill} color="success" size="small" sx={{ mr: 0.75, mb: 0.75 }} />)}</Box>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Missing Skills</Typography>
                <Box>{candidate.missing_skills.length ? candidate.missing_skills.map((skill) => <Chip key={skill} label={skill} variant="outlined" size="small" sx={{ mr: 0.75, mb: 0.75 }} />) : <Typography color="text.secondary">No required skill gaps.</Typography>}</Box>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}

export default RankedCandidates;
