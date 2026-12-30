import type { LiveMapReport } from "../lib/sylhetZoneCoords";

/**
 * DEMO DATA ONLY — Used only when fewer than 10 live reports with valid
 * coordinates are returned from the backend API.
 * All coordinates are rounded to 3 decimal places (~110 m privacy rule).
 */
const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

export const DEMO_MAP_REPORTS: LiveMapReport[] = [
  {
    id: "demo-1",
    kind: "lost",
    title: "Black Leather Wallet",
    area: "Zindabazar",
    lat: 24.895,
    lng: 91.869,
    createdAt: hoursAgo(3),
  },
  {
    id: "demo-2",
    kind: "found",
    title: "Samsung Galaxy Earbuds",
    area: "Zindabazar",
    lat: 24.896,
    lng: 91.871,
    createdAt: hoursAgo(8),
  },
  {
    id: "demo-3",
    kind: "found",
    title: "Silver Analog Wristwatch",
    area: "Ambarkhana",
    lat: 24.904,
    lng: 91.869,
    createdAt: hoursAgo(14),
  },
  {
    id: "demo-4",
    kind: "lost",
    title: "Student ID Card & Lanyard",
    area: "Ambarkhana",
    lat: 24.905,
    lng: 91.871,
    createdAt: hoursAgo(20),
  },
  {
    id: "demo-5",
    kind: "lost",
    title: "Blue Laptop Backpack",
    area: "Subid Bazar",
    lat: 24.905,
    lng: 91.858,
    createdAt: hoursAgo(36),
  },
  {
    id: "demo-6",
    kind: "found",
    title: "House Keys with Red Tag",
    area: "Subid Bazar",
    lat: 24.903,
    lng: 91.857,
    createdAt: hoursAgo(52),
  },
  {
    id: "demo-7",
    kind: "found",
    title: "Prescription Glasses Case",
    area: "Rikabi Bazar",
    lat: 24.897,
    lng: 91.862,
    createdAt: hoursAgo(72),
  },
  {
    id: "demo-8",
    kind: "lost",
    title: "Matte Black Power Bank",
    area: "Rikabi Bazar",
    lat: 24.898,
    lng: 91.86,
    createdAt: hoursAgo(96),
  },
  {
    id: "demo-9",
    kind: "found",
    title: "Black Folding Umbrella",
    area: "Upashahar",
    lat: 24.888,
    lng: 91.883,
    createdAt: hoursAgo(120),
  },
  {
    id: "demo-10",
    kind: "lost",
    title: "Calculus Textbook (Stewart)",
    area: "Upashahar",
    lat: 24.889,
    lng: 91.881,
    createdAt: hoursAgo(180),
  },
  {
    id: "demo-11",
    kind: "found",
    title: "Stainless Water Bottle",
    area: "Zindabazar",
    lat: 24.893,
    lng: 91.868,
    createdAt: hoursAgo(260),
  },
  {
    id: "demo-12",
    kind: "lost",
    title: "Motorcycle Key Fob",
    area: "Ambarkhana",
    lat: 24.902,
    lng: 91.868,
    createdAt: hoursAgo(420),
  },
];
