/* =====================================================================
   ✏️  All site content lives here. Edit this file; the rest of the site
   is generated from it by the modules in js/sections/.
   ===================================================================== */

export const profile = {
  name: "Lakshya Dhingra",
  firstName: "Lakshya",
  lastName: "Dhingra",
  role: "Software Engineer",
  tagline:
    "CS student at Arizona State University building full-stack web apps, cloud pipelines and AI agents, from hackathon weekends to production at U-Haul.",
  location: "Tempe, AZ",
  email: "ldhingra@asu.edu",
  github: "https://github.com/LakshyaDhingra",
  linkedin: "https://www.linkedin.com/in/lakshya-dhingra",
  resume: "assets/resume.pdf",
  // Your photo: drop assets/photo.jpg (or .png / .webp) in and it shows up automatically.
  // It's git-ignored. Set a different path here only if you want to use another file.
  photo: "",
  status: "Open to Summer 2027 internships & new-grad roles",
};

export const marquee = [
  "React", "Next.js", "TypeScript", "Python", "AWS Bedrock", "Terraform",
  "FastAPI", "Blazor / .NET", "Electron", "Java", "SQL", "CI/CD",
];

export const about = {
  paragraphs: [
    "I'm a Computer Science student at Arizona State University (Barrett, The Honors College) with a minor in Business. I like building things people actually use, whether that's internal tools for an engineering team or an app built in a 36-hour hackathon.",
    "Lately I've been working at the intersection of web apps and AI agents: a Text-to-SQL agent on AWS Bedrock at Smurfit Westrock, and an agentic chatbot for a developer portal at U-Haul. Outside class I help run Hacker Devils, ASU's hackathon club.",
  ],
  credits: [
    { k: "Currently", v: "SWE Intern (Capstone) @ U-Haul" },
    { k: "Studying", v: "CS @ ASU · 4.0 GPA" },
    { k: "Favourite album", v: "Thriller · Michael Jackson" },
  ],
};

/* PROJECTS (hackathon and personal work; industry work lives in jobs below)
   event: shown above the title. highlights: bullet points in the details panel.
   category: filter buttons appear once there are 5+ projects.
   pattern:  sun | stripes | circles | grid | waves | split
   live/code: leave "" to hide that button. */
export const projects = [
  {
    title: "Impulsa", year: "2025", event: "HackASU", category: "Hackathon",
    sticker: "3rd prize", c1: "#c2452d", c2: "#f2b134", pattern: "sun",
    blurb:
      "An AI culture-shock assistant that helps international students adapt to a new country and university.",
    highlights: [
      "Claude-powered chatbot giving real-time cultural guidance",
      "Gamified, Duolingo-style culture-learning challenges",
      "90+ university profiles across 10+ countries",
      "Community forum for peer support",
    ],
    stack: ["Next.js", "TypeScript", "Clerk", "Claude API", "Tailwind CSS"],
    live: "", code: "",
  },
  {
    title: ".sct", year: "2026", event: "CalHacks", category: "Hackathon",
    c1: "#1c1c2b", c2: "#7cf2c4", pattern: "grid",
    blurb:
      "A desktop app for injection-only sharing of secrets such as API keys and card details: the recipient can use them without ever seeing them.",
    highlights: [
      "Secrets encrypted with the macOS Keychain",
      "SpacetimeDB relay connecting senders and recipients",
      "AirDrop sharing with teammates",
      "Mock Apple Wallet cards pushed to iPhone",
    ],
    stack: ["Electron", "TypeScript", "React", "SpacetimeDB"],
    live: "", code: "",
  },
  {
    title: "This Portfolio", year: "2026", event: "Personal project", category: "Personal",
    c1: "#d9c7a3", c2: "#7a2e2e", pattern: "split",
    blurb:
      "The site you're on: an interactive 3D portfolio built with Three.js and vanilla JavaScript modules, with every sound synthesized in the browser.",
    highlights: [
      "Content rendered from a single data module",
      "Generative audio and mechanical sound effects built with the Web Audio API",
      "Real-time 3D scene with soft shadows, spring physics and object picking",
    ],
    stack: ["JavaScript", "Three.js", "WebGL", "Web Audio API"],
    live: "", code: "https://github.com/LakshyaDhingra",
  },
];

/* WORK EXPERIENCE, newest first. kind: "Work" | "Leadership" */
export const jobs = [
  {
    role: "Software Engineering Intern (Capstone)", company: "U-Haul", kind: "Work",
    time: "Aug 2026 — Now", place: "",
    points: [
      "Built a Blazor web portal, hosted on .NET, that the development team uses to create and test rental contracts.",
      "Set up CI/CD pipelines for the portal with Terraform and Azure Pipelines.",
      "Developed an agentic chatbot for the portal using U-Haul's AI gateway and middleware services.",
    ],
    tags: ["Blazor", ".NET", "Terraform", "Azure", "AI agents"],
  },
  {
    role: "Digital & IT Intern", company: "Smurfit Westrock", kind: "Work",
    time: "May — Aug 2026", place: "",
    points: [
      "Deployed a React + FastAPI web app to AWS for the Pricing Analytics team. It became the model for future company apps, with lower latency and a better UI.",
      "Built a Text-to-SQL chatbot agent with React and AWS Bedrock Agents for daily use, reducing time spent on database searches.",
      "Automated Excel workflows in Python and supported data analysis for corrugated plants.",
    ],
    tags: ["React", "FastAPI", "AWS", "Bedrock", "Python"],
  },
  {
    role: "Outreach Officer & Sponsorship Coordinator", company: "Hacker Devils · ASU", kind: "Leadership",
    time: "Jan 2025 — May 2026", place: "",
    points: [
      "Grew club membership by 50–60 students with a 3-person outreach team, through LinkedIn and in-class pitches.",
      "Ran the club's social media and coordinated sponsorships and joint events with other clubs.",
    ],
    tags: ["Outreach", "Sponsorships"],
  },
  {
    role: "Student Leader", company: "Grand Challenge Scholars Program · ASU", kind: "Leadership",
    time: "Aug 2025 — May 2026", place: "",
    points: [
      "Designed promotional material and ran Instagram outreach to increase event participation.",
      "Helped write weekly newsletters on opportunities, requirements and success strategies.",
    ],
    tags: ["Communication", "Design"],
  },
];

/* SKILLS. Each group is drawn as a cassette; color = cassette shell colour */
export const skills = [
  { title: "Languages", color: "#2b2b2b",
    items: ["Python", "Java", "JavaScript", "TypeScript", "SQL", "C", "C++", "Prolog", "Scheme", "HTML5", "CSS3"] },
  { title: "Frameworks & Tools", color: "#8a2f1d",
    items: ["React", "Next.js", "Node.js", "Blazor", "Electron", "Tailwind CSS", "Clerk", "Anime.js", "Git", "Terraform"] },
  { title: "Cloud & Concepts", color: "#24435a",
    items: ["AWS", "AWS Bedrock", "Azure Pipelines", "REST APIs", "CI/CD", "OOP", "Data Structures & Algorithms"] },
];

/* EDUCATION */
export const education = [
  { title: "B.S. Computer Science, Minor in Business", where: "Arizona State University", time: "Expected May 2027",
    note: "Barrett, The Honors College · GPA 4.0" },
];
