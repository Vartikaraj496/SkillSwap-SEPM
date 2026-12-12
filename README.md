# SkillSwap

**Learn Together, Grow Together — A Peer-to-Peer Student Skill Exchange Platform**

SkillSwap is a free, student-oriented web application designed to help college learners share what they know and learn new skills from one another through mutual, collaborative exchanges.

---

## 📖 About the Project

### Problem Statement
Students often want to learn practical skills outside their primary coursework—such as programming, UI/UX design, video editing, public speaking, or foreign languages—but face barriers like expensive paid courses, fragmented study groups, and difficulty finding peers with complementary interests.

### The SkillSwap Solution
SkillSwap provides a dedicated campus peer-to-peer skill exchange platform where students can:
- List skills they are confident teaching and skills they want to learn.
- Discover compatible peers using an automated matching engine that highlights two-way (mutual) skill swaps.
- Send and manage learning requests, mark exchanges as completed, and rate their learning partners.

### Purpose in Student Communities
Built as a **Software Engineering and Project Management (SEPM)** academic project, SkillSwap fosters collaborative learning, strengthens peer mentorship across departments, and encourages zero-cost knowledge sharing within the student community.

---

## 🎯 Objectives

- **Promote Peer-to-Peer Learning:** Enable students to learn directly from fellow students across engineering, design, academics, languages, business, and creative fields.
- **Encourage Skill Exchange:** Support mutual two-way knowledge trading where both participants act as mentor and learner.
- **Help Students Discover Learning Opportunities:** Provide searchable, filterable discovery with compatibility scores and transparent match explanations.
- **Support Collaborative Knowledge Sharing:** Track exchange lifecycles, peer reviews, notifications, and recent activity in a unified student workspace.

---

## ✨ Key Features

All features documented below are implemented in the current client-side application:

### 1. Landing Page (`index.html`)
- Hero showcase illustrating a two-way mutual skill swap preview.
- Three-step **How It Works** guide for onboarding new students.
- Interactive **Skill Categories** grid (`Programming & Tech`, `Design & Creative`, `Academics & Science`, `Languages & Comm`, `Career & Business`, and `Music & Lifestyle`) showing live mentor counts.
- **Featured Peers** section and live platform statistics banner (`Active Student Peers`, `Unique Skills Shared`, `Active & Completed Swaps`, and `$0` course fees).

### 2. Student Registration & Login (`register.html`, `login.html`, `js/auth.js`)
- **Student Registration:** Validates full name, email format (with duplicate email prevention), college/university name, password (minimum 6 characters), optional bio, and interactive tag editors for **Skills You Can Teach** and **Skills You Want to Learn** with clickable skill suggestions.
- **Password Hashing:** Hashes passwords client-side with a per-user salt using the Web Crypto API (`SHA-256`), including a pure-JavaScript SHA-256 fallback for `file://` contexts.
- **Login & Quick Demo Access:** Standard email/password sign-in plus one-click demo login buttons for pre-seeded student accounts (`Skill@123`) and the demo admin account (`Admin@123`).

### 3. Student Dashboard (`dashboard.html`, `js/dashboard.js`)
- Personalized welcome banner with a dynamic **Profile Completion** meter (tracking full name, college, bio, teaching skills, learning interests, and profile photo).
- KPI summary cards for **Skill Matches**, **Pending Requests**, **Accepted Swaps**, and **Average Rating / Reviews**.
- Quick views for **Suggested Skill Matches**, **Pending Learning Requests** (Accept, Reject, Cancel), **Accepted Exchanges** (Mark Completed, Leave Review), **My Skill Exchange Profile**, and **Recent Activity**.

### 4. Profile Management (`profile.html`, `js/profile.js`)
- Edit full name, college/university, bio, teaching skill tags, and learning skill tags.
- Upload a local profile photo (resized client-side via HTML5 Canvas to 240px JPEG for `LocalStorage` efficiency) or revert to an initials-based avatar.
- View completed swap count, average star rating, and all peer reviews received.

### 5. Explore Skills (`explore.html`, `js/explore.js`)
- Live search across student names, colleges, bios, teaching skills, and learning interests.
- Filter by **Skill Category** pills, **Specific Teaching Skill** dropdown, and **Match Type** (`All Peers`, `Can Teach What I Want`, `Mutual Two-Way Swaps Only`).
- Sort results by **Best Match %**, **Highest Rated**, **Most Skills Shared**, **Name (A–Z)**, or **Recently Joined**.
- Open detailed student profile modals and send learning requests directly from peer cards.

### 6. Smart Skill Matching (`js/matching.js`)
- Compares a signed-in student's learning goals and teaching skills against every peer's profile.
- Classifies matches into compatibility tiers with percentage scores and plain-English reasons:
  - **Mutual Swap** (`82%–99%`): Both students teach a skill the other wants to learn.
  - **Teaches Your Goal** (`58%–79%`): The peer teaches one or more skills on your learning list.
  - **Seeks Your Skill** (`38%–54%`): The peer wants to learn a skill you can teach.
  - **Related Field / Community Peer** (`12%–34%`): Category-level affinity or general peer discovery.
- Automatically generates match notifications when a user registers or updates skills.

### 7. Exchange Requests & Reviews (`requests.html`, `js/requests.js`, `js/app.js`)
- **Connect Modal:** Select the desired skill to learn, optionally offer a skill in return, and attach an introductory message (prevents duplicate pending requests for the same skill).
- **Tabbed Request Management:** Organized into **Incoming Requests**, **Sent Requests**, and **Accepted & Completed**.
- **Lifecycle Actions:** Accept or reject incoming requests, cancel pending outgoing requests, and mark accepted exchanges as completed.
- **Ratings & Reviews:** Submit a 1–5 star rating and written review once an exchange is marked completed (one review per user per exchange).

### 8. Notifications, Activity & Theme Support (`js/notifications.js`, `js/app.js`)
- Header notification bell with an unread badge and dropdown panel supporting **Mark as read**, **Mark all read**, and direct navigation links for incoming requests, request acceptance/rejection, completed exchanges, and new matches.
- Per-user recent activity log and non-blocking toast notifications.
- Persistent **Light / Dark Mode** toggle and responsive mobile navigation drawer.

### 9. Admin Console (`admin.html`, `js/admin.js`)
- Local prototype moderation console accessible via the demo moderator account (`admin@skillswap.edu`).
- Displays platform metrics (**Registered Students**, **Total Skills Listed**, **Total Learning Requests**, **Accepted Exchanges**).
- Searchable **Student Management** table (inspect or remove student profiles and associated records), **Review Moderation** table (delete reviews), and a **Reset Demo Data** action to restore the initial seeded dataset.

---

## 🛠️ Technology Stack

| Technology | Purpose in SkillSwap |
| :--- | :--- |
| **HTML5** | Semantic page structure across the 8 multi-page views (`index.html`, `login.html`, `register.html`, `dashboard.html`, `profile.html`, `explore.html`, `requests.html`, `admin.html`) and modal dialogs. |
| **CSS3** | Custom design system (`css/style.css`) with CSS variables for Light/Dark themes, cards, badges, and forms, paired with responsive media queries (`css/responsive.css`) for desktop, tablet, and mobile viewports. |
| **Vanilla JavaScript** | Modular client-side application logic (`js/*.js`) handling authentication, Web Crypto `SHA-256` hashing, skill tag editors, matching calculations, request workflows, Canvas avatar resizing, notifications, and DOM rendering with HTML escaping. |
| **Browser LocalStorage** | Client-side persistence for users, active session, exchange requests, reviews, notifications, activity logs, theme preference, and initial demo seed data. |

> **Note:** This application is a 100% client-side frontend implementation. No backend server, cloud database, Supabase, MySQL, or external API is integrated in the current codebase.

---

## 📁 Project Structure

```text
SkillSwap-SEPM/
├── README.md
├── index.html
├── login.html
├── register.html
├── dashboard.html
├── profile.html
├── explore.html
├── requests.html
├── admin.html
├── assets/
│   ├── icons/
│   │   └── logo.svg
│   └── images/
│       └── campus-exchange.svg
├── css/
│   ├── style.css
│   └── responsive.css
├── images/
│   ├── WhatsApp Image 2026-12-08 at 19.56.27 (2).jpeg
│   ├── WhatsApp Image 2026-12-08 at 19.56.27.jpeg
│   ├── WhatsApp Image 2026-12-08 at 19.56.28 (2).jpeg
│   ├── WhatsApp Image 2026-12-08 at 19.56.28 (4).jpeg
│   ├── WhatsApp Image 2026-12-08 at 19.56.28.jpeg
│   ├── WhatsApp Image 2026-12-08 at 19.56.29 (2).jpeg
│   └── WhatsApp Image 2026-12-08 at 19.56.29.jpeg
├── js/
│   ├── admin.js
│   ├── app.js
│   ├── auth.js
│   ├── dashboard.js
│   ├── explore.js
│   ├── matching.js
│   ├── notifications.js
│   ├── profile.js
│   ├── requests.js
│   └── storage.js
└── requirements/
    ├── SkillSwap_Data_Dictionary.docx
    ├── SkillSwap_SRS.docx
    └── SkillSwap_SRS.pdf
```

---

## 🚀 Installation and Setup

SkillSwap has no build step or package dependencies (`package.json` is not required). You can run it directly in any modern web browser.

### 1. Download or Clone the Repository

```bash
git clone https://github.com/Vartikaraj496/SkillSwap-SEPM.git
cd SkillSwap-SEPM
```

*(Alternatively, download the repository ZIP from GitHub and extract it.)*

### 2. Run Locally

**Option A: Local Development Server (Recommended)**
Using a local static server avoids browser restrictions on `file://` URLs:

- **VS Code Live Server:** Open the `SkillSwap-SEPM` folder in VS Code, right-click `index.html`, and choose **Open with Live Server**.
- **Python HTTP Server:**
  ```bash
  python -m http.server 8000
  ```
  Then open `http://localhost:8000` in your browser.
- **Node.js (`serve`):**
  ```bash
  npx serve .
  ```

**Option B: Open Directly in Browser**
Double-click `index.html` to open it in Chrome, Edge, or Firefox. The application includes a pure-JS `SHA-256` fallback in `js/storage.js` so login and registration still function under `file://`.

---

## 🧭 How to Use

1. **Register or Log In:**
   - Open `register.html` to create a student profile with your name, email, college, password, skills you can teach, and skills you want to learn.
   - Or open `login.html` and use one of the **Quick Demo Login** buttons (`Aarav`, `Ananya`, `Rohan`, or `Admin Demo`) to explore pre-seeded profiles immediately.
2. **Manage Your Profile (`profile.html`):**
   - Update your bio, upload a profile photo, and add or remove teaching and learning skill tags to keep matches accurate.
3. **Review Your Dashboard (`dashboard.html`):**
   - Check your profile completion percentage, top suggested matches, pending requests, accepted swaps, and recent activity.
4. **Explore Skills & Discover Matches (`explore.html`):**
   - Search by keyword, filter by skill category or match type (`Mutual Two-Way Swaps Only`), and sort by compatibility score or rating.
   - Click **View Profile** to inspect a student's skills and reviews.
5. **Send & Manage Exchange Requests (`requests.html`):**
   - Click **Connect** on any peer card, choose the skill you want to learn and an optional skill to offer in return, and send your request.
   - Use the **Incoming Requests**, **Sent Requests**, and **Accepted & Completed** tabs to accept, reject, cancel, mark swaps as completed, and leave 1–5 star reviews.
6. **Admin Demo Console (`admin.html`):**
   - Switch to the demo moderator account to inspect platform statistics, remove student listings or reviews, or click **Reset Demo Data** to restore the initial dataset.

---

## 💾 Data Storage

The current implementation stores all application state in the browser's **`LocalStorage`** (`js/storage.js`). On first launch, `ensureSeeded()` automatically populates demo students, an admin account, sample requests, reviews, notifications, and activity logs under the following keys:

- `skillswap_users_v1` — Registered student and demo admin profiles (with salted SHA-256 password hashes)
- `skillswap_session_v1` — Active logged-in user session
- `skillswap_requests_v1` — Pending, accepted, rejected, cancelled, and completed exchange requests
- `skillswap_reviews_v1` — Peer ratings and review comments
- `skillswap_notifications_v1` — Per-user notifications and read states
- `skillswap_activities_v1` — Recent user activity feed (capped at 200 entries)
- `skillswap_theme_v1` — Light/Dark theme preference
- `skillswap_seeded_v1` — Seed initialization flag

### Current Storage Limitations
- **Browser- and Device-Specific:** Data lives only in the current browser profile on one device and does not sync across different browsers or computers.
- **No Centralized Multi-User Persistence:** Multiple real users on different devices cannot share a live database; all accounts interact within the same local browser storage.
- **Volatile Client Storage:** Clearing browser site data removes newly created accounts, requests, and reviews (restoring seeded demo data on reload).
- **Simulated Security & Admin Roles:** Authentication and admin moderation run purely on the client side for academic demonstration purposes.

---

## 🚀 Future Enhancements

The following capabilities are planned for future iterations and are **not yet implemented**:

- **Backend Integration:** Build a dedicated REST or GraphQL server (e.g., Node.js/Express or Django) to handle business logic and API endpoints.
- **Centralized Database:** Integrate a persistent relational or cloud database (such as PostgreSQL or MySQL) for shared multi-user data across devices.
- **Improved Matching Recommendations:** Enhance compatibility scoring with skill proficiency levels, availability schedules, and weighted recommendation models.
- **Real-Time Notifications & Messaging:** Add WebSocket-based real-time alerts and in-app chat for scheduling peer learning sessions.
- **Enhanced Security & Authentication:** Implement server-side password hashing (`bcrypt`/`Argon2`), JWT or session-cookie authentication, campus email verification, and role-based access control.

---

## 👥 Team Members

| Sl. No. | Name | USN |
| :---: | :--- | :--- |
| 1 | Fatimah Zahra | `1BY24CS084` |
| 2 | Charvi Reddy | `1TE24CS092` |
| 3 | Tilak Kumar B L | `1TD24CS320` |
| 4 | Vartika Raj | `1TE24CS314` |

---

## 🎓 Academic Information

- **Institution:** BMS Institute of Technology and Management
- **Department:** Computer Science and Engineering
- **Course:** Software Engineering and Project Management (SEPM)
- **Academic Year:** 2026–27

---

## 🔗 Repository Information

- **GitHub Repository:** [https://github.com/Vartikaraj496/SkillSwap-SEPM](https://github.com/Vartikaraj496/SkillSwap-SEPM)

---

## 📄 License

No license file has been specified in this repository.
