
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";

import CandidateDashboard from "./pages/CandidateDashboard";
import RecruiterDashboard from "./pages/RecruiterDashboard";

import ProtectedRoute from "./components/auth/ProtectedRoute";

import JobManagement from "./pages/recruiter/JobManagement";
import JobListings from "./pages/candidate/JobListings";
import JobDetails from "./pages/candidate/JobDetails";
import MyApplications from "./pages/candidate/MyApplications";
import CandidateProfile from "./pages/candidate/CandidateProfile";
import ResumeManagement from "./pages/candidate/ResumeManagement";
import MatchResults from "./pages/candidate/MatchResults";
import RecruiterApplications from "./pages/recruiter/RecruiterApplications";
import RankedCandidates from "./pages/recruiter/RankedCandidates";
import RecruiterProfilePage from "./pages/recruiter/RecruiterProfile";

function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Candidate protected routes */}
      <Route element={<ProtectedRoute allowedRole="candidate" />}>
        <Route
          path="/candidate/dashboard"
          element={<CandidateDashboard />}
        />

        <Route
          path="/candidate/jobs"
          element={<JobListings />}
        />

        <Route
          path="/candidate/jobs/:jobId"
          element={<JobDetails />}
        />

        <Route
          path="/candidate/applications"
          element={<MyApplications />}
        />
        <Route path="/candidate/profile" element={<CandidateProfile />} />
        <Route path="/candidate/resumes" element={<ResumeManagement />} />
        <Route path="/candidate/matches" element={<MatchResults />} />
      </Route>

      {/* Recruiter protected routes */}
      <Route element={<ProtectedRoute allowedRole="recruiter" />}>
        <Route
          path="/recruiter/dashboard"
          element={<RecruiterDashboard />}
        />

        <Route
          path="/recruiter/jobs"
          element={<JobManagement />}
        />
        <Route path="/recruiter/applications" element={<RecruiterApplications />} />
        <Route path="/recruiter/jobs/:jobId/candidates" element={<RankedCandidates />} />
        <Route path="/recruiter/profile" element={<RecruiterProfilePage />} />
      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default App;
