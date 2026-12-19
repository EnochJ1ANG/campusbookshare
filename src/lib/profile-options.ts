/**
 * Pure, client-safe USM academic & reading profile options.
 * Never import `@/lib/prisma` in this file.
 */

export const USM_SCHOOLS = [
  "School of Computer Sciences",
  "School of Management",
  "School of Mathematical Sciences",
  "School of Electrical & Electronic Engineering",
  "School of Humanities",
  "School of Biological Sciences",
  "School of Communication",
  "School of Educational Studies",
] as const;

export const FAVORITE_GENRE_OPTIONS = [
  "Computer Science",
  "Software Engineering",
  "AI & Data",
  "Systems",
  "Networking",
  "Algorithms",
  "Mathematics",
  "Engineering",
  "Business & Economics",
  "Science & Sustainability",
  "Sustainability",
  "Self-Improvement",
  "General Reading",
] as const;

export const MAJOR_SUGGESTIONS = [
  "Software Engineering",
  "Intelligent Computing",
  "Computing Infrastructure",
  "Data Science",
  "Business Analytics",
  "Finance",
  "Applied Mathematics",
  "Statistics",
  "Electrical Engineering",
  "Environmental Biology",
  "Digital Media & Communication",
] as const;

export function parseFavoriteGenres(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}
