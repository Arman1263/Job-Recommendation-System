import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Chip, Container, LinearProgress, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { getMyMatches, type MatchHistory } from "../../services/matchingService";

function MatchResults() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<MatchHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyMatches()
      .then(setMatches)
      .catch(() => setError("Unable to load match results."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: 5 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }}>AI Match Results</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Review matched skills, gaps, and recommendations.</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Typography>Loading matches...</Typography> : matches.length === 0 ? (
        <Alert severity="info">No matches yet. Open a job and generate a match.</Alert>
      ) : (
        <Stack spacing={2}>
          {matches.map((match) => (
            <Card key={match.match_id} variant="outlined">
              <CardContent>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>{match.job_title}</Typography>
                    <Typography color="text.secondary">{match.company_name}</Typography>
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>{match.matching_score.toFixed(1)}%</Typography>
                </Box>
                <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, match.matching_score))} sx={{ my: 2, height: 8, borderRadius: 5 }} />
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Matched Skills</Typography>
                <Box sx={{ mb: 2 }}>{match.matched_skills.map((skill) => <Chip key={skill} label={skill} color="success" size="small" sx={{ mr: 0.75, mb: 0.75 }} />)}</Box>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Skills to Develop</Typography>
                <Box sx={{ mb: 2 }}>{match.missing_skills.length ? match.missing_skills.map((skill) => <Chip key={skill} label={skill} variant="outlined" size="small" sx={{ mr: 0.75, mb: 0.75 }} />) : <Typography color="text.secondary">No major skill gaps identified.</Typography>}</Box>
                {match.recommendations.length > 0 && <Typography color="text.secondary">{match.recommendations.join(" • ")}</Typography>}
                <Button variant="outlined" sx={{ mt: 2 }} onClick={() => navigate(`/candidate/jobs/${match.job_id}`)}>View Job</Button>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}

export default MatchResults;
