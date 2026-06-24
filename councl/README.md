# Councl

A dating app where you bring your people. Users can invite up to 3 trusted friends to form a "council" that browses and nominates candidates on their behalf — then the user holds a **Council Meeting** to make the final call, armed with compatibility scores and council endorsements.

---

## Architecture

```
councl/
├── backend/          Node.js + Express + Prisma (PostgreSQL)
└── mobile/           React Native (bare workflow)
```

---

## Backend Setup

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in DATABASE_URL, JWT secrets, Google, Twilio, AWS, SMTP
```

### 3. Run database migrations & seed
```bash
npx prisma migrate dev --name init
npm run prisma:seed
```

### 4. Start dev server
```bash
npm run dev
```

---

## Mobile Setup

### 1. Install dependencies
```bash
cd mobile
npm install
cd ios && pod install && cd ..
```

### 2. Configure Google Sign-In
- Create a project in Google Cloud Console
- Enable Google Sign-In, get your `webClientId`
- Replace `YOUR_GOOGLE_WEB_CLIENT_ID` in `src/screens/auth/WelcomeScreen.js`

### 3. Run
```bash
# iOS
npx react-native run-ios

# Android
npx react-native run-android
```

---

## Key Features

### Authentication
- Google OAuth (single tap)
- Phone number + SMS verification (Twilio)
- Email magic link

### Profile Setup (5-step onboarding)
1. Basic info (name, DOB, gender, bio)
2. Photos & videos (up to 5)
3. Prompt answers (2–3 from curated list)
4. Full questionnaire (religion, ethnicity, education, income, vices, politics, family plans, etc.)
5. Match preferences (age range, distance, gender, ethnicity, religion, height, vice tolerances)

### Strata System
Users are tiered 1–5 based on **education × income**. By default, users only see matches in their tier. They can opt-in to see adjacent tiers (±1), with an "outside strata" badge on those profiles.

| Tier | Label |
|------|-------|
| 1 | Elite |
| 2 | Professional |
| 3 | Established |
| 4 | Growing |
| 5 | Emerging |

### Compatibility Quotient (0–100)
Weighted score across: religion (12%), family plans (15%), dating intention (12%), relationship type (10%), politics (10%), vices, age, distance, ethnicity. **Council boost**: +5 pts per council member who independently nominated the same candidate (max +15).

### Council System
1. User invites up to **3 people** to their council via email/phone
2. Council members accept → can browse profiles on behalf of the main user
3. Council members swipe right to **nominate** candidates
4. Main user opens **Council Meeting** to see all nominations, ordered by compatibility score
5. Main user **approves** (sends a like) or **passes** each nomination
6. If the candidate already liked the main user → instant match

### Matching & Chat
- Standard mutual like → match → real-time chat (Socket.io)
- Council-approved likes also trigger matches if mutual

---

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/auth/google` | POST | Google sign-in |
| `/api/auth/phone/send-code` | POST | Send SMS code |
| `/api/auth/phone/verify` | POST | Verify SMS code |
| `/api/profile/me` | GET | Get my profile |
| `/api/profile/questionnaire` | POST | Save questionnaire |
| `/api/discovery/feed` | GET | Get discovery feed |
| `/api/likes/:userId` | POST | Like or pass |
| `/api/matches` | GET | Get all matches |
| `/api/messages/:matchId` | GET/POST | Chat messages |
| `/api/council/my` | GET | My council |
| `/api/council/invite` | POST | Invite member |
| `/api/council/:id/feed` | GET | Browse feed as council member |
| `/api/council/:id/like/:candidateId` | POST | Nominate candidate |
| `/api/council/meeting` | GET | Get council nominations |
| `/api/council/meeting/:id/decide` | POST | Approve or pass |
| `/api/media/upload` | POST | Upload photo/video |
| `/api/verification/income` | POST | Submit income doc |

---

## Third-Party Services Needed

| Service | Purpose | Sign up |
|---------|---------|---------|
| Google Cloud | OAuth + Google Sign-In | console.cloud.google.com |
| Twilio | SMS verification | twilio.com |
| AWS S3 | Photo/video storage | aws.amazon.com |
| SendGrid | Transactional email | sendgrid.com |
| Stripe / Persona | Income verification (future) | persona.com |

---

## Income Verification Flow
Users can submit pay stubs / tax docs. Documents go to S3 with private access. An admin review queue (future: Persona integration) verifies and marks `incomeVerified = true` on the profile.
