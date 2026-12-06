# SaathCare — On-Ground Care & Support for Parents of NRI Families in India

SaathCare is a full-stack web application built on React, TypeScript, Tailwind CSS, Express, Firebase Authentication, Cloud Firestore, and Firebase Storage. It connects NRI adult children living abroad (US, UK, Canada, UAE, Australia, Singapore) with vetted local care partners in India (launching in Bengaluru, expanding to Delhi NCR, Hyderabad, and Pune).

## Architecture Overview

- **Frontend (`src/`)**: Vite + React 19 + TypeScript + Tailwind CSS v4 with light/dark theme support.
- **Backend (`server.ts`)**: Express server on port `3000` with security headers, sliding-window IP rate limiting, and server-side validation for `/api/consultations`, `/api/support`, and `/api/health`.
- **Database & Auth (`firebase-applet-config.json`, `firestore.rules`)**: Firebase Authentication (Google Sign-In + Email/Password), Cloud Firestore with strict PII isolation and role-based access control, and Firebase Storage for visit photo uploads.

## Firebase Setup Notes

1. **Google Authentication** is pre-configured by Firebase provisioning.
2. **Email/Password Authentication**: If Email/Password sign-up or login shows an `operation-not-allowed` notice, enable **Email/Password** in the Firebase Console under **Authentication → Sign-in method** for project `gen-lang-client-0626578701`.
3. **Security Rules**: Hardened rules live in `firestore.rules` and are validated with `@firebase/eslint-plugin-security-rules`.

## Database Structure (`firebase-blueprint.json`)

- `/users/{userId}` — Non-PII profile metadata (`displayName`, `photoURL`, `role`, `accountStatus`, `nriCountry`, `createdAt`, `lastLoginAt`, `updatedAt`).
- `/users/{userId}/private/info` — Strictly isolated PII (`email`, `phone`, `whatsappNumber`, `cityAbroad`, notification & theme preferences).
- `/admins/{userId}` — Administrator grant records.
- `/parents/{parentId}` — Parent care profiles (`ownerId`, `fullName`, `age`, `relationship`, `city`, `neighborhood`, `address`, `phone`, `primaryConditions`, `preferredHospital`, `planTier`, `assignedPartnerName`, `careStatus`).
- `/careRequests/{requestId}` — Doctor appointment escorts, medicine delivery, routine errands, and emergency coordination requests.
- `/visitReports/{reportId}` — Photo-backed visit reports with vitals summaries, prescription checks, and two-sided (`familyRating`, `parentRating`) quality ratings.
- `/notifications/{notificationId}` — Per-user in-app notifications.
- `/consultations/{consultationId}` — Free 20-minute care-plan consultation bookings.
- `/activityLogs/{logId}` — Operational audit trail accessible to verified admins.

## Scripts & Deployment

- `npm run dev` — Start Express + Vite dev server on port `3000`.
- `npm run lint` — TypeScript type check (`tsc --noEmit`).
- `npm run build` — Build production client bundle into `dist/`.
- `npm start` — Serve production Express app.

## Verification Checklist

- [ ] Register / Sign in with Google and Email/Password (verify Email/Password enabled in Firebase Console).
- [ ] Verify Remember Me persistence, Forgot Password reset email, Email Verification banner, Change Password, and Account Deletion.
- [ ] Add, edit, and delete a Parent Care Profile under `/parents`.
- [ ] Submit and cancel a Care Request under `/requests`.
- [ ] Rate a photo-backed Visit Report under `/reports`.
- [ ] Test Admin Console (`/admin`) user status controls, partner assignments, and visit report publishing.
