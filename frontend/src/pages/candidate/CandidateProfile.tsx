import { useEffect, useState, type FormEvent } from "react";
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import { getCandidateProfile, updateCandidateProfile } from "../../services/profileService";

function CandidateProfile() {
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    location: "",
    headline: "",
    skills: "",
    experience: "",
    education: "",
    preferences: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getCandidateProfile()
      .then((profile) => setForm({
        full_name: profile.full_name,
        phone: profile.phone || "",
        location: profile.location || "",
        headline: profile.headline || "",
        skills: (profile.skills || []).join(", "),
        experience: (profile.experience || [])
          .map((item) => String(item.summary || item.title || "")).filter(Boolean).join("\n"),
        education: (profile.education || [])
          .map((item) => String(item.summary || item.degree || "")).filter(Boolean).join("\n"),
        preferences: profile.preferences
          ? JSON.stringify(profile.preferences)
          : "",
      }))
      .catch(() => setError("Unable to load profile"))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await updateCandidateProfile({
        full_name: form.full_name,
        phone: form.phone || null,
        location: form.location || null,
        headline: form.headline || null,
        skills: [...new Set(form.skills.split(",").map((item) => item.trim()).filter(Boolean))],
        experience: form.experience.split("\n").map((item) => item.trim()).filter(Boolean).map((summary) => ({ summary })),
        education: form.education.split("\n").map((item) => item.trim()).filter(Boolean).map((summary) => ({ summary })),
        preferences: form.preferences.trim()
          ? JSON.parse(form.preferences)
          : {},
      });
      setMessage("Profile updated successfully.");
    } catch {
      setError("Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Container sx={{ py: 5 }}><Typography>Loading profile...</Typography></Container>;

  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, border: "1px solid #E2E8F0" }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>Candidate Profile</Typography>
        {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            <TextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <TextField label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <TextField label="Professional Headline" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
            <TextField label="Skills" placeholder="Python, FastAPI, SQL" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} helperText="Separate skills with commas." />
            <TextField label="Experience" multiline minRows={3} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} helperText="Enter one experience summary per line." />
            <TextField label="Education" multiline minRows={3} value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} helperText="Enter one education summary per line." />
            <TextField label="Preferences (JSON)" multiline minRows={2} value={form.preferences} onChange={(e) => setForm({ ...form, preferences: e.target.value })} placeholder='{"desired_locations":["Pune"],"employment_types":["Full-time"]}' />
            <Button type="submit" variant="contained" disabled={saving}>{saving ? "Saving..." : "Save Profile"}</Button>
          </Stack>
        </Box>
      </Paper>
    </Container>
  );
}

export default CandidateProfile;
