// All site content lives here. Edit this file; the pages render from it.
// progress is a number from 0 to 100.
// kind controls the pill colour: "live" (green), "wip" (amber) or "" (grey).
window.PORTFOLIO = {
  profile: {
    name: "Your Name",
    handle: "yourname",
    status: "open to work",
    tagline:
      "Software developer building fast, quiet, well-made tools. Currently shipping side projects and learning in public.",
    email: "hello@yourname.dev",
    yearsBuilding: "6+",
    links: [
      { label: "GitHub", url: "#", side: true },
      { label: "LinkedIn", url: "#", side: true },
      { label: "X", url: "#", side: true },
      { label: "Resume", url: "#", side: false },
    ],
  },

  now: [
    {
      title: "Building Project One",
      text: "Getting the first public beta out the door.",
    },
    {
      title: "Studying Java",
      text: "Working through collections and generics.",
    },
  ],

  projects: [
    {
      name: "Project One",
      status: "Beta",
      kind: "live",
      featured: true,
      pitch: "A one-line pitch: what it does, who it’s for, and why it exists.",
      progress: 72,
      updated: "updated this week",
      tags: ["TypeScript", "React", "PostgreSQL"],
      next: "auth flow, then public launch.",
    },
    {
      name: "Project Two",
      status: "Building",
      kind: "wip",
      pitch: "Describe the problem you’re solving and the approach you’re taking.",
      progress: 45,
      updated: "updated 2 weeks ago",
      tags: ["Java", "Spring", "Docker"],
      next: "REST API and test coverage.",
    },
    {
      name: "Project Three",
      status: "Planning",
      kind: "",
      pitch: "An early idea with a clear goal. Add a repo or demo link when ready.",
      progress: 15,
      updated: "started this month",
      tags: ["Python", "CLI"],
      next: "finalize the spec and scaffold the repo.",
    },
  ],

  // topic state: "done", "doing" or "" (not started)
  learning: [
    {
      name: "Java",
      status: "Active",
      kind: "live",
      desc: "Core language, practicing every topic with small hands-on tasks in IntelliJ IDEA.",
      progress: 40,
      detail: "4 of 10 topics",
      cadence: "daily practice",
      topics: [
        { t: "Syntax and types", s: "done" },
        { t: "Control flow", s: "done" },
        { t: "Classes and objects", s: "done" },
        { t: "Inheritance and interfaces", s: "done" },
        { t: "Collections and generics", s: "doing" },
        { t: "Exceptions", s: "" },
        { t: "Streams and lambdas", s: "" },
        { t: "File I/O", s: "" },
        { t: "Concurrency", s: "" },
        { t: "Build tools and testing", s: "" },
      ],
    },
    {
      name: "Spring Boot",
      status: "Starting",
      kind: "wip",
      desc: "Building REST APIs once the Java fundamentals feel solid.",
      progress: 10,
      detail: "",
      cadence: "next up",
      topics: [
        { t: "Project setup", s: "doing" },
        { t: "Controllers and routing", s: "" },
        { t: "Data access", s: "" },
        { t: "Security basics", s: "" },
      ],
    },
    {
      name: "Data structures",
      status: "Ongoing",
      kind: "",
      desc: "A slow, steady practice alongside everything else.",
      progress: 25,
      detail: "",
      cadence: "weekly sessions",
      topics: [
        { t: "Arrays and lists", s: "done" },
        { t: "Hash maps", s: "doing" },
        { t: "Trees", s: "" },
        { t: "Graphs", s: "" },
      ],
    },
  ],

  about: {
    intro: [
      "Based in Nairobi, working with teams anywhere. I like learning in public and shipping small things often.",
      "Outside of work I tinker with side projects and write about what I learn.",
    ],
    stack: ["TypeScript", "React", "Java", "Python", "PostgreSQL", "Docker", "Linux"],
    experience: [
      {
        role: "Senior Developer, Company A",
        period: "2024 – Present",
        summary: "Led a rewrite that cut load times in half.",
      },
      {
        role: "Developer, Company B",
        period: "2021 – 2024",
        summary: "Shipped customer-facing features end to end.",
      },
      {
        role: "Junior Developer, Company C",
        period: "2019 – 2021",
        summary: "Learned the craft, fixed a lot of bugs.",
      },
    ],
  },
};