# Mwalimu Mkononi: Web App

The web front end for an AI tutor aimed at Kenyan CBC (Competency-Based Curriculum) students. Students pick a grade, subject and mode, then chat with the tutor or take quizzes. It also handles sign-up, login and M-Pesa subscription payments. It talks to the [cbc-agent](https://github.com/cepha-create/cbc-agent) backend.

> Built from the open-source "ChatGPT clone" Vite + React + Chakra UI tutorial template by Esther Agbaje, then heavily extended for this project.

## Features

- **Chat interface:** conversation threads with history, a sidebar to switch or delete threads, and Markdown responses with math rendering (KaTeX).
- **Grade, subject and mode selectors:** Grade 8 currently offers English, Science, SST, Kiswahili, Pre-Technical, Maths and CRE; Grade 9 is limited so far. Modes are Learning and Testing.
- **Interactive quizzes:** multiple choice, open-ended (reveal the model answer), table matching and fill-in-the-blank, with scoring and progress saved in the browser.
- **Illustrations:** images returned with answers open in a lightbox.
- **Accounts:** register, login, logout, email verification resend, forgot and reset password, with automatic session refresh.
- **Subscriptions:** a Credits page showing free-question usage, with M-Pesa payment by phone number and status polling.
- **Feedback:** send feedback from the sidebar.
- **Resilience:** detects when the backend is unreachable, and prompts users to refresh when a new version is deployed.
- **Theming:** light and dark mode, responsive layout for mobile.

## Tech stack

React 18, TypeScript, Vite, Chakra UI v3, React Router, React Hook Form with Zod, react-markdown (remark-gfm, remark-math, rehype-katex), deployed on Vercel.

## Project structure

```
src/
  App.tsx                 Routing, chat state, thread handling
  main.tsx                App entry and provider
  top-section.tsx         Grade, subject and mode menus
  middle-section.tsx      Message list and image lightbox
  bottom-section.tsx      Message input
  sidebar.tsx             Threads, feedback, account actions
  QuizCard.tsx            Quiz renderer (mcq, open, table, fill-in-the-blank)
  QuizTypes.ts            Quiz type definitions
  MarkdownMessage.tsx     Markdown and math rendering
  pages/                  login, register, forgot/reset password, Credits
  context/                Auth and backend-status providers
  lib/auth.ts             Auth helpers and apiFetch (session refresh, device ID)
  components/ui/          Chakra UI components
scripts/write-version.js  Writes public/version.json at build time
```

## Getting started

Requires Node.js 20 or later.

```bash
git clone https://github.com/cepha-create/cbc-ui.git
cd cbc-ui
npm install
```

Create a `.env` file:

```
VITE_API_URL=http://localhost:8000
VITE_SUPABASE_URL=<your Supabase project URL>
```

Run it:

```bash
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm run preview   # preview the production build
npm run lint      # lint the code
```

The backend ([cbc-agent](https://github.com/cepha-create/cbc-agent)) must be running and must allow your front-end origin in its CORS settings.

## Deployment

Deployed on Vercel. `vercel.json` rewrites all routes to `index.html` so client-side routing works. The prebuild step writes `public/version.json`, which the app polls every 5 minutes to tell users when a new version is available.

## Credits

Based on the ChatGPT Clone tutorial template by Esther Agbaje (https://github.com/estheragbaje/chatgpt-clone-tutorial).
