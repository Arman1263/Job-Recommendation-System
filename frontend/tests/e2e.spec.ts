import { test, expect } from "@playwright/test";

function createResumePdf(): Buffer {
  const content = "BT /F1 12 Tf 20 140 Td (Python FastAPI PostgreSQL resume) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}

test("candidate and recruiter live browser workflows", async ({ browser }) => {
  test.setTimeout(120_000);
  const suffix = Date.now();
  const candidateContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const recruiterContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const candidate = await candidateContext.newPage();
  const recruiter = await recruiterContext.newPage();

  const candidateErrors: string[] = [];
  const recruiterErrors: string[] = [];
  candidate.on("console", (message) => {
    if (message.type() === "error") candidateErrors.push(message.text());
  });
  recruiter.on("console", (message) => {
    if (message.type() === "error") recruiterErrors.push(message.text());
  });

  await candidate.goto("http://127.0.0.1:5173/register");
  await candidate.getByLabel("Full Name").fill("Browser Candidate");
  await candidate.getByLabel("Email Address").fill(`browser_candidate_${suffix}@example.com`);
  await candidate.getByRole("textbox", { name: "Password", exact: true }).fill("StrongPass123");
  await candidate.getByRole("textbox", { name: "Confirm Password", exact: true }).fill("StrongPass123");
  await candidate.getByRole("button", { name: "Candidate" }).click();
  await candidate.getByRole("button", { name: "Create Account" }).click();
  await expect(candidate).toHaveURL(/\/login$/);

  await candidate.getByLabel("Email Address").fill(`browser_candidate_${suffix}@example.com`);
  await candidate.getByRole("textbox", { name: "Password", exact: true }).fill("StrongPass123");
  await candidate.getByRole("button", { name: "Login" }).click();
  await expect(candidate).toHaveURL(/\/candidate\/dashboard$/);

  await candidate.goto("http://127.0.0.1:5173/candidate/profile");
  await candidate.getByLabel("Phone").fill("5551234567");
  await candidate.getByLabel("Location").fill("Pune");
  await candidate.getByLabel("Professional Headline").fill("Browser Test Developer");
  await candidate.getByLabel("Skills").fill("Python, FastAPI, PostgreSQL");
  await candidate.getByLabel("Experience").fill("Backend Developer at TalentMatch");
  await candidate.getByLabel("Education").fill("Bachelor of Computer Applications");
  await candidate.getByLabel("Preferences (JSON)").fill('{"desired_locations":["Pune"],"employment_types":["Full-time"]}');
  await candidate.getByRole("button", { name: "Save Profile" }).click();
  await expect(candidate.getByText("Profile updated successfully")).toBeVisible();

  await candidate.goto("http://127.0.0.1:5173/candidate/resumes");
  await candidate.locator('input[type="file"]').setInputFiles({
    name: "test_resume.pdf",
    mimeType: "application/pdf",
    buffer: createResumePdf(),
  });
  await expect(candidate.getByText("Resume uploaded successfully")).toBeVisible({ timeout: 15000 });

  await recruiter.goto("http://127.0.0.1:5173/register");
  await recruiter.getByRole("button", { name: "Recruiter" }).click();
  await recruiter.getByLabel("Full Name").fill("Browser Recruiter");
  await recruiter.getByLabel("Email Address").fill(`browser_recruiter_${suffix}@example.com`);
  await recruiter.getByRole("textbox", { name: "Password", exact: true }).fill("StrongPass123");
  await recruiter.getByRole("textbox", { name: "Confirm Password", exact: true }).fill("StrongPass123");
  await recruiter.getByRole("button", { name: "Create Account" }).click();
  await expect(recruiter).toHaveURL(/\/login$/);

  await recruiter.getByLabel("Email Address").fill(`browser_recruiter_${suffix}@example.com`);
  await recruiter.getByRole("textbox", { name: "Password", exact: true }).fill("StrongPass123");
  await recruiter.getByRole("button", { name: "Login" }).click();
  await expect(recruiter).toHaveURL(/\/recruiter\/dashboard$/);

  await recruiter.goto("http://127.0.0.1:5173/recruiter/profile");
  await recruiter.getByLabel("Company Name").fill("TalentMatch Browser Co");
  await recruiter.getByLabel("Company Website").fill("https://example.com");
  await recruiter.getByRole("button", { name: "Save Profile" }).click();
  await expect(recruiter.getByText("Profile updated successfully")).toBeVisible();

  await recruiter.goto("http://127.0.0.1:5173/recruiter/jobs");
  await recruiter.getByRole("button", { name: "Create Job" }).click();
  await recruiter.getByLabel("Job Title").fill(`Browser Python Engineer ${suffix}`);
  await recruiter.getByLabel("Job Description").fill("Build production Python APIs using FastAPI, PostgreSQL, Docker, and REST services.");
  await recruiter.getByLabel("Required Skills").fill("Python, FastAPI, PostgreSQL, Docker");
  await recruiter.getByLabel("Location").fill("Pune");
  await recruiter.getByLabel("Employment Type").click();
  await recruiter.getByRole("option", { name: "Full-time" }).click();
  await recruiter.getByLabel("Required Experience (Years)").fill("2");
  await recruiter.getByRole("button", { name: "Create Job" }).click();
  await expect(recruiter.getByText(`Browser Python Engineer ${suffix}`)).toBeVisible();

  await candidate.goto("http://127.0.0.1:5173/candidate/jobs");
  await candidate.getByLabel("Search job title").fill(`Browser Python Engineer ${suffix}`);
  await candidate.getByRole("button", { name: "Search Jobs" }).click();
  await expect(candidate.getByText(`Browser Python Engineer ${suffix}`)).toBeVisible({ timeout: 15000 });
  await candidate.getByRole("button", { name: "View Details" }).click();
  await expect(candidate).toHaveURL(/\/candidate\/jobs\/[^/]+$/);
  await candidate.locator('input[type="file"]').setInputFiles({
    name: "test_resume.pdf",
    mimeType: "application/pdf",
    buffer: createResumePdf(),
  });
  await expect(candidate.getByText(/uploaded and selected/i)).toBeVisible({ timeout: 15000 });
  await expect(candidate.getByText(/Selected: test_resume\.pdf/i)).toBeVisible();
  await candidate.getByRole("button", { name: "Generate AI Match" }).click();
  await expect(candidate.getByText(/Match score:/)).toBeVisible({ timeout: 30000 });
  await candidate.getByRole("button", { name: "Apply Now" }).click();
  await expect(candidate.getByText("Your application has been submitted successfully")).toBeVisible();

  await recruiter.goto("http://127.0.0.1:5173/recruiter/applications");
  await expect(recruiter.getByText("Browser Candidate")).toBeVisible({ timeout: 15000 });
  await expect(recruiter.getByText(/Download Resume:/)).toBeVisible();
  await recruiter.getByRole("combobox", { name: "Status", exact: true }).click();
  await recruiter.getByRole("option", { name: "shortlisted" }).click();

  await candidate.goto("http://127.0.0.1:5173/candidate/applications");
  await expect(candidate.getByText("shortlisted", { exact: false })).toBeVisible({ timeout: 15000 });

  await candidate.goto("http://127.0.0.1:5173/candidate/matches");
  await expect(candidate.getByText(`Browser Python Engineer ${suffix}`)).toBeVisible({ timeout: 15000 });

  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
    await candidate.setViewportSize(viewport);
    await candidate.goto("http://127.0.0.1:5173/candidate/dashboard");
    await expect(candidate.getByText("TalentMatch")).toBeVisible();
  }

  expect(candidateErrors.filter((text) => !text.includes("favicon"))).toEqual([]);
  expect(recruiterErrors.filter((text) => !text.includes("favicon"))).toEqual([]);

  await candidateContext.close();
  await recruiterContext.close();
});
