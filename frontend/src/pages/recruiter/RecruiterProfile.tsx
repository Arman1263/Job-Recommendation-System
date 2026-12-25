import { useEffect, useState, type FormEvent } from "react";
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from "@mui/material";
import { getRecruiterProfile, updateRecruiterProfile } from "../../services/profileService";

function RecruiterProfilePage() {
  const [form, setForm] = useState({ full_name: "", company_name: "", company_website: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getRecruiterProfile()
      .then((profile) => setForm({
        full_name: profile.full_name,
        company_name: profile.company_name,
        company_website: profile.company_website || "",
      }))
      .catch(() => setError("Unable to load recruiter profile"))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      await updateRecruiterProfile({
        full_name: form.full_name,
        company_name: form.company_name,
        company_website: form.company_website || null,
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
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>Recruiter Profile</Typography>
        {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={submit}>
          <Stack spacing={2}>
            <TextField label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            <TextField label="Company Name" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} required />
            <TextField label="Company Website" value={form.company_website} onChange={(e) => setForm({ ...form, company_website: e.target.value })} />
            <Button type="submit" variant="contained" disabled={saving}>{saving ? "Saving..." : "Save Profile"}</Button>
          </Stack>
        </Box>
      </Paper>
    </Container>
  );
}

export default RecruiterProfilePage;
