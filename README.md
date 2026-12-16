# ScholarQuest — Gamified MERN Exam Portal (MCQ & CQ)

An advanced, school-friendly, gamified MERN (MongoDB, Express, React, Node.js) Examination Platform designed to keep students engaged while giving admins/teachers complete control over MCQ & CQ assessments, student credentials, live schedules, and topic-level weakness analytics.

## What Was Fixed & Upgraded (v2)
1. **Fixed `403 (Forbidden)` on `/api/admin/create-exam`**:
   - Added automatic session/role verification (`GET /api/auth/me`) and Axios response interceptors that immediately redirect stale/non-admin tokens to Login with a clear message instead of silently failing with 403.
   - Enhanced backend `adminOnly` middleware to fetch the live user role from MongoDB (`User.findById(decoded.id)`) so role checks never fail due to outdated JWT payloads, and returns descriptive error reasons.
   - Added explicit `Authorization: Bearer <token>` handling and server port `5001` fallback option if macOS ControlCenter occupies port `5000` (configured cleanly on `5000` by default with clear instructions).
2. **Senior UI/UX Overhaul (School-Student Friendly & Gamified)**:
   - **Student Experience**: XP Points, Level progression badges, Study Streak counter, Mastery Progress Bars per topic, interactive Question Navigator Grid (Answered / Marked for Review / Unanswered), Question Flagging during exams, Live Countdown Warning states, and Detailed Post-Exam Review Modal showing correct answers & teacher feedback.
   - **Admin / Teacher Experience**: KPI Analytics Cards, Student Search & Credential Manager (with one-click copy ID/Password and password reset), Exam Preview & Question Editor (edit/remove added questions before publishing), Exam Window Management (Start Time + End Deadline + Duration), and Rich CQ Grading Drawer with Teacher Feedback notes.

## Quick Setup

### 1. Backend (`server/`)
```bash
cd server
npm install
npm run seed   # Seeds Admin (ADMIN-01 / admin123) + Demo Student (STD-101 / pass123)
npm run dev    # Starts API on http://localhost:5000
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev    # Starts Vite app on http://localhost:5173
```
