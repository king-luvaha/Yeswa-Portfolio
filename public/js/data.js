// All site content lives here. Edit this file; the pages render from it.
//
// Progress is computed, not typed in:
//   - items with `topics` (learning) or `milestones` (projects) get their % from
//     how many entries are "done".
//   - `progress` (0-100) is only a fallback for items with no checklist.
// Checklist entry state: "done", "doing" or "" (not started).
// kind controls the pill colour: "live" (green), "wip" (amber) or "" (grey).
//
// IDs: saved progress is stored under each item's `id` and each topic/milestone's `id`,
// never under the visible text. So you can rename an item or fix a typo freely. Rules:
//   - every project and learning item has a unique `id: "slug"`, written first in the item;
//   - every topic/milestone has an `id`, unique inside its item (numbers are fine);
//   - never change an id once you have saved progress under it, and never reuse a retired
//     one. A new topic gets a new number, even if you place it in the middle of the list.
window.PORTFOLIO = {
  profile: {
    name: "Ezra Yeswa",
    handle: "ezrayeswa",
    status: "open to work",
    tagline:
      "Software developer building fast, quiet, well-made tools. Currently shipping side projects and learning in public.",
    email: "ezrayeswa@gmail.com",
    yearsBuilding: "2+",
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
      name: "Module 1: System Information",
      status: "Building",
      kind: "live",
      featured: true,
      pitch: "A modular Bash script that queries and formats core host diagnostics—including OS distribution, kernel version, hostname, and system uptime—for quick terminal audits.",
      updated: "updated this week",
      tags: ["Bash", "Vim", "Linux"],
      milestones: [
        { t: "Operating System Information", s: "" },
        { t: "Kernel Information", s: "" },
        { t: "Hostname", s: "" },
        { t: "Current User", s: "" },
        { t: "System Uptime", s: "" },
        { t: "Memory Information", s: "" },
        { t: "CPU Information", s: "" },
        { t: "Disk Information", s: "" },
      ],
    },
    {
      id: "project-two",
      name: "Project Two",
      status: "Building",
      kind: "wip",
      pitch: "Describe the problem you’re solving and the approach you’re taking.",
      updated: "updated 2 weeks ago",
      tags: ["Java", "Spring", "Docker"],
      milestones: [
        { id: 1, t: "Repo setup", s: "done" },
        { id: 2, t: "Domain model", s: "done" },
        { id: 3, t: "REST API", s: "" },
        { id: 4, t: "Test coverage", s: "" },
        { id: 5, t: "Docker deploy", s: "" },
      ],
    },
    {
      id: "project-three",
      name: "Project Three",
      status: "Planning",
      kind: "",
      pitch: "An early idea with a clear goal. Add a repo or demo link when ready.",
      updated: "started this month",
      tags: ["Python", "CLI"],
      milestones: [
        { id: 1, t: "Idea and goals", s: "done" },
        { id: 2, t: "Finalize the spec", s: "doing" },
        { id: 3, t: "Scaffold the repo", s: "" },
        { id: 4, t: "First working version", s: "" },
      ],
    },
  ],

  learning: [
    {
      id: "java",
      name: "Java",
      status: "Ongoing", // "Active", "Ongoing", "Starting"
      kind: "wip", // "live" (green), "wip" (amber) or "" (grey)
      desc: "Core language, practicing every topic with small hands-on tasks in IntelliJ IDEA.",
      cadence: "daily practice",
      topics: [
        { id: 1, t: "How Java runs, and your first program", s: "done" },
        { id: 2, t: "Variables and primitive types", s: "done" },
        { id: 3, t: "Operators, expressions, and Strings (basics)", s: "done" },
        { id: 4, t: "Making decisions: if and switch", s: "done" },
        { id: 5, t: "Loops", s: "doing" },
        { id: 6, t: "Methods", s: "" },
        { id: 7, t: "Arrays", s: "" },
        { id: 8, t: "Classes and objects", s: "" },
        { id: 9, t: "Constructors and encapsulation", s: "" },
        { id: 10, t: "Inheritance, interfaces, and polymorphism", s: "" },
        { id: 11, t: "Collections (ArrayList, HashMap, Set) and generics", s: "" },
        { id: 12, t: "Exceptions", s: "" },
        { id: 13, t: "Files and input/output", s: "" },
        { id: 14, t: "Lambdas and Streams", s: "" },
        { id: 15, t: "Records, enums, Optional, and testing", s: "" },
      ],
    },
    {
      id: "bash",
      name: "Bash scripting",
      status: "Active", // "Active", "Ongoing", "Starting"
      kind: "live", // "live" (green), "wip" (amber) or "" (grey)
      desc: "Daily reps in the terminal, one topic at a time.",
      cadence: "daily sessions",
      topics: [
        { id: 1, t: "Functions", s: "done" },
        { id: 2, t: "Conditionals", s: "done" },
        { id: 3, t: "For Loops", s: "done" },
        { id: 4, t: "Input/output", s: "done" },
        { id: 5, t: "Case statements", s: "done" },
        { id: 6, t: "Indexed arrays", s: "done" },
        { id: 7, t: "Associative arrays", s: "done" },
        { id: 8, t: "IFS varaible", s: "done" },
        { id: 9, t: "Command substitution", s: "done" },
        { id: 10, t: "Arithmetic expression", s: "done" },
        { id: 11, t: "Process substitution", s: "done" },
        { id: 12, t: "cut and tr", s: "done" },
        { id: 13, t: "find command", s: "done" },
        { id: 14, t: "bash arguments", s: "done" },
        { id: 15, t: "pipe status", s: "done" },
        { id: 16, t: "timing commands", s: "done" },
        { id: 17, t: "sourcing code", s: "done" },
        { id: 18, t: "curlies vs. parens", s: "done" },
        { id: 19, t: "return vs. output", s: "done" },
        { id: 20, t: "parameter expansion", s: "done" },
        { id: 21, t: "array expansion", s: "done" },
        { id: 22, t: "basic globbing", s: "done" },
        { id: 23, t: "extended globbing", s: "done" },
        { id: 24, t: "glob shell options", s: "done" },
        { id: 25, t: "brace expansion", s: "done" },
        { id: 26, t: "numeric brace expansion", s: "done" },
        { id: 27, t: "understanding printf", s: "done" },
        { id: 28, t: "date formatting", s: "done" },
        { id: 29, t: "regular expressions", s: "done" },
        { id: 30, t: "using mapfile", s: "done" },
        { id: 31, t: "brackets vs.test", s: "done" },
        { id: 32, t: "special strings", s: "done" },
        { id: 33, t: "trap signals", s: "done" },
        { id: 34, t: "named pipes", s: "done" },
        { id: 35, t: "color output", s: "done" },
        { id: 36, t: "cursor commands", s: "done" },
        { id: 37, t: "is a tty", s: "done" },
        { id: 38, t: "customizing bash", s: "done" },
        { id: 39, t: "readline shortcuts", s: "done" },
        { id: 40, t: "pitfall: is", s: "done" },
        { id: 41, t: "aliases with arguments", s: "done" },
        { id: 42, t: "pitfall: string length", s: "done" },
        { id: 43, t: "forkbomb", s: "done" },
      ],
    },
  ],

  about: {
    intro: [
      "Based in Nairobi, working with teams anywhere. I like learning in public and shipping small things often.",
      "Outside of work I tinker with side projects and write about what I learn.",
    ],
    stack: ["Bash", "Vim", "Linux", "Python", "Java", "PostgreSQL", "Postman", "Git"],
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