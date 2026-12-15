export const SUBJECTS = [
  "Computer Science", "Mathematics", "Physics", "Chemistry", "Biology", "Medicine",
  "Engineering", "Economics", "Business", "Law", "Languages", "Literature",
  "History", "Psychology", "Arts & Design", "Exam Prep", "Other",
];

export const ACADEMIC_LEVELS = [
  { value: "high_school", label: "High school" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "postgraduate", label: "Postgraduate / Master's" },
  { value: "doctoral", label: "PhD / Doctoral" },
  { value: "self_learner", label: "Self-directed learner" },
  { value: "other", label: "Other" },
];

export const levelLabel = (v) => ACADEMIC_LEVELS.find((l) => l.value === v)?.label || "";

export const SUGGESTED_INTERESTS = [
  "algorithms", "web development", "machine learning", "calculus", "statistics", "organic chemistry",
  "anatomy", "microeconomics", "writing", "spanish", "physics", "exam prep", "data science", "design",
];
