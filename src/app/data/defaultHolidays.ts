import type { NormalizedHoliday, HolidayType } from "../utils/holidays";

export const RAW_HOLIDAYS_CSV = `year,date,holiday_name,category,status,weekday,source_note
2026,2026-01-01,New Year's Day,Public,Official/Published,Thursday,2026 published Tamil Nadu holiday calendar
2026,2026-01-15,Pongal,Public,Official/Published,Thursday,2026 published Tamil Nadu holiday calendar
2026,2026-01-16,Thiruvalluvar Day,Public,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-01-17,Uzhavar Thirunal,Public,Official/Published,Saturday,2026 published Tamil Nadu holiday calendar
2026,2026-01-26,Republic Day,National,Official/Published,Monday,2026 published Tamil Nadu holiday calendar
2026,2026-02-01,Thaipusam,State,Official/Published,Sunday,2026 published Tamil Nadu holiday calendar
2026,2026-03-19,Telugu New Year's Day,State,Official/Published,Thursday,2026 published Tamil Nadu holiday calendar
2026,2026-03-21,Ramzan / Eid-ul-Fitr,Religious,Official/Published,Saturday,2026 published Tamil Nadu holiday calendar
2026,2026-03-31,Mahavir Jayanti,Religious,Official/Published,Tuesday,2026 published Tamil Nadu holiday calendar
2026,2026-04-03,Good Friday,Religious,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Official/Published,Tuesday,2026 published Tamil Nadu holiday calendar
2026,2026-04-14,Tamil New Year's Day,State,Official/Published,Tuesday,2026 published Tamil Nadu holiday calendar
2026,2026-05-01,May Day,State,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-05-28,Bakrid / Eid-ul-Adha,Religious,Official/Published,Thursday,2026 published Tamil Nadu holiday calendar
2026,2026-06-26,Muharram,Religious,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-08-15,Independence Day,National,Official/Published,Saturday,2026 published Tamil Nadu holiday calendar
2026,2026-08-26,Milad-un-Nabi,Religious,Official/Published,Wednesday,2026 published Tamil Nadu holiday calendar
2026,2026-09-04,Krishna Jayanthi,State/Religious,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-09-14,Vinayakar Chathurthi,State/Religious,Official/Published,Monday,2026 published Tamil Nadu holiday calendar
2026,2026-10-02,Gandhi Jayanti,National,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2026,2026-10-19,Ayudha Pooja,State,Official/Published,Monday,2026 published Tamil Nadu holiday calendar
2026,2026-10-20,Vijaya Dasami,State,Official/Published,Tuesday,2026 published Tamil Nadu holiday calendar
2026,2026-11-08,Deepavali,State/Religious,Official/Published,Sunday,2026 published Tamil Nadu holiday calendar
2026,2026-12-25,Christmas,Religious,Official/Published,Friday,2026 published Tamil Nadu holiday calendar
2027,2027-01-01,New Year's Day,Public,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2027,2027-01-15,Pongal,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2027,2027-01-15,Thiruvalluvar Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2027,2027-01-16,Uzhavar Thirunal,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2027,2027-01-23,Thaipusam,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2027,2027-01-26,Republic Day,National,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2027,2027-03-10,Ramzan / Eid-ul-Fitr,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2027,2027-03-26,Good Friday,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2027,2027-04-08,Telugu New Year's Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2027,2027-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2027,2027-04-14,Tamil New Year's Day,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2027,2027-04-19,Mahavir Jayanti,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2027,2027-05-01,May Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2027,2027-05-17,Bakrid / Eid-ul-Adha,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2027,2027-06-16,Muharram,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2027,2027-08-15,Independence Day,National,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2027,2027-08-16,Krishna Jayanthi,State/Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2027,2027-09-04,Vinayakar Chathurthi,State/Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2027,2027-10-02,Gandhi Jayanti,National,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2027,2027-10-11,Ayudha Pooja,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2027,2027-10-12,Vijaya Dasami,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2027,2027-10-29,Deepavali,State/Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2027,2027-12-25,Christmas,Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2028,2028-01-01,New Year's Day,Public,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2028,2028-01-14,Pongal,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-01-15,Thiruvalluvar Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2028,2028-01-16,Uzhavar Thirunal,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2028,2028-01-26,Republic Day,National,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2028,2028-02-11,Thaipusam,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-03-30,Telugu New Year's Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2028,2028-03-31,Ramzan / Eid-ul-Fitr,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-04-10,Mahavir Jayanti,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-04-14,Good Friday,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-04-14,Tamil New Year's Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2028,2028-05-01,May Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-06-05,Bakrid / Eid-ul-Adha,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-06-26,Muharram,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-08-15,Independence Day,National,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2028,2028-08-16,Krishna Jayanthi,State/Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2028,2028-08-27,Vinayakar Chathurthi,State/Religious,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2028,2028-09-26,Milad-un-Nabi,Religious,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2028,2028-10-02,Gandhi Jayanti,National,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-10-16,Ayudha Pooja,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2028,2028-10-17,Vijaya Dasami,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2028,2028-11-18,Deepavali,State/Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2028,2028-12-25,Christmas,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2029,2029-01-01,New Year's Day,Public,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2029,2029-01-14,Pongal,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2029,2029-01-15,Thiruvalluvar Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2029,2029-01-16,Uzhavar Thirunal,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2029,2029-01-26,Republic Day,National,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2029,2029-02-11,Thaipusam,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2029,2029-03-30,Telugu New Year's Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2029,2029-03-31,Ramzan / Eid-ul-Fitr,Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2029,2029-04-10,Mahavir Jayanti,Religious,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2029,2029-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2029,2029-04-14,Tamil New Year's Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2029,2029-04-18,Good Friday,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2029,2029-05-01,May Day,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2029,2029-06-17,Bakrid / Eid-ul-Adha,Religious,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2029,2029-07-06,Muharram,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2029,2029-08-15,Independence Day,National,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2029,2029-08-16,Krishna Jayanthi,State/Religious,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2029,2029-08-27,Vinayakar Chathurthi,State/Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2029,2029-09-05,Milad-un-Nabi,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2029,2029-10-01,Ayudha Pooja,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2029,2029-10-02,Gandhi Jayanti,National,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2029,2029-10-02,Vijaya Dasami,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2029,2029-10-20,Deepavali,State/Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2029,2029-12-25,Christmas,Religious,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2030,2030-01-01,New Year's Day,Public,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2030,2030-01-14,Pongal,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2030,2030-01-15,Thiruvalluvar Day,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2030,2030-01-16,Uzhavar Thirunal,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2030,2030-01-20,Thaipusam,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2030,2030-01-26,Republic Day,National,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2030,2030-04-09,Telugu New Year's Day,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2030,2030-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2030,2030-04-14,Tamil New Year's Day,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2030,2030-05-01,May Day,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2030,2030-08-15,Independence Day,National,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2030,2030-10-02,Gandhi Jayanti,National,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2030,2030-12-25,Christmas,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2031,2031-01-01,New Year's Day,Public,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2031,2031-01-15,Pongal,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2031,2031-01-16,Thiruvalluvar Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2031,2031-01-17,Uzhavar Thirunal,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2031,2031-01-26,Republic Day,National,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2031,2031-02-06,Thaipusam,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2031,2031-04-08,Telugu New Year's Day,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2031,2031-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2031,2031-04-14,Tamil New Year's Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2031,2031-05-01,May Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2031,2031-08-15,Independence Day,National,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2031,2031-10-02,Gandhi Jayanti,National,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2031,2031-12-25,Christmas,Religious,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2032,2032-01-01,New Year's Day,Public,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2032,2032-01-15,Pongal,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2032,2032-01-16,Thiruvalluvar Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2032,2032-01-17,Uzhavar Thirunal,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2032,2032-01-26,Republic Day,National,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2032,2032-01-27,Thaipusam,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2032,2032-04-08,Telugu New Year's Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2032,2032-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2032,2032-04-14,Tamil New Year's Day,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2032,2032-05-01,May Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2032,2032-08-15,Independence Day,National,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2032,2032-10-02,Gandhi Jayanti,National,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2032,2032-12-25,Christmas,Religious,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2033,2033-01-01,New Year's Day,Public,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2033,2033-01-14,Pongal,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2033,2033-01-15,Thiruvalluvar Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2033,2033-01-16,Thaipusam,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2033,2033-01-16,Uzhavar Thirunal,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2033,2033-01-26,Republic Day,National,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2033,2033-04-08,Telugu New Year's Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2033,2033-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2033,2033-04-14,Tamil New Year's Day,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2033,2033-05-01,May Day,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2033,2033-08-15,Independence Day,National,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2033,2033-10-02,Gandhi Jayanti,National,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2033,2033-12-25,Christmas,Religious,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2034,2034-01-01,New Year's Day,Public,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2034,2034-01-14,Pongal,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2034,2034-01-15,Thiruvalluvar Day,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2034,2034-01-16,Uzhavar Thirunal,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2034,2034-01-26,Republic Day,National,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2034,2034-02-02,Thaipusam,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2034,2034-04-09,Telugu New Year's Day,State,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2034,2034-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2034,2034-04-14,Tamil New Year's Day,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2034,2034-05-01,May Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2034,2034-08-15,Independence Day,National,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2034,2034-10-02,Gandhi Jayanti,National,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2034,2034-12-25,Christmas,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-01-01,New Year's Day,Public,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-01-15,Pongal,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-01-15,Thiruvalluvar Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-01-16,Uzhavar Thirunal,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2035,2035-01-24,Thaipusam,State,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2035,2035-01-26,Republic Day,National,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2035,2035-02-19,Bakrid / Eid-ul-Adha,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-03-21,Muharram,Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2035,2035-03-23,Good Friday,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2035,2035-04-09,Telugu New Year's Day,State,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-04-14,Dr. B.R. Ambedkar's Birthday,National/State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2035,2035-04-14,Tamil New Year's Day,State,Forecast,Saturday,Long-range planning estimate; verify against official TN notification
2035,2035-04-20,Mahavir Jayanti,Religious,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2035,2035-05-01,May Day,State,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2035,2035-05-21,Milad-un-Nabi,Religious,Forecast,Monday,Long-range planning estimate; verify against official TN notification
2035,2035-08-15,Independence Day,National,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2035,2035-08-26,Krishna Jayanthi,State/Religious,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2035,2035-09-05,Vinayakar Chathurthi,State/Religious,Forecast,Wednesday,Long-range planning estimate; verify against official TN notification
2035,2035-10-02,Gandhi Jayanti,National,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2035,2035-10-11,Ayudha Pooja,State,Forecast,Thursday,Long-range planning estimate; verify against official TN notification
2035,2035-10-12,Vijaya Dasami,State,Forecast,Friday,Long-range planning estimate; verify against official TN notification
2035,2035-10-30,Deepavali,State/Religious,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification
2035,2035-12-02,Ramzan / Eid-ul-Fitr,Religious,Forecast,Sunday,Long-range planning estimate; verify against official TN notification
2035,2035-12-25,Christmas,Religious,Forecast,Tuesday,Long-range planning estimate; verify against official TN notification`;

export function parseCSVHolidays(csv: string, targetYear?: number): NormalizedHoliday[] {
  const lines = csv.trim().split("\n");
  if (lines.length <= 1) return [];

  const results: NormalizedHoliday[] = [];
  const seenKeys = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Simple CSV parser supporting quotes
    const parts: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        parts.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    parts.push(current.trim());

    if (parts.length < 4) continue;

    const rowYear = parseInt(parts[0], 10);
    const dateStr = parts[1]; // YYYY-MM-DD
    const holidayName = parts[2];
    const category = parts[3]; // Public, State, National, Religious, National/State, State/Religious
    const status = parts[4] || "Published";
    const weekday = parts[5] || "";
    const sourceNote = parts[6] || "";

    if (targetYear && rowYear !== targetYear) continue;

    const key = `${dateStr}_${holidayName.toLowerCase().replace(/\W+/g, "")}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const isState = category.includes("State");
    const isNational = category.includes("National") || category.includes("Public");
    const isReligious = category.includes("Religious");

    const type: HolidayType = isState ? "STATE_HOLIDAY" : isNational ? "PUBLIC_HOLIDAY" : "FESTIVAL";
    const state = isState ? "TN" : "ALL";
    const color = isState ? "#f59e0b" : isNational ? "#3b82f6" : "#ec4899";

    results.push({
      id: `csv_${rowYear}_${dateStr}_${holidayName.replace(/\W+/g, "_")}`,
      date: dateStr,
      name: holidayName,
      localName: holidayName,
      type,
      country: "IN",
      state,
      isHoliday: true,
      color,
      note: `${category} (${weekday}) — ${sourceNote || status}`,
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}

export function getDefaultHolidaysForYear(year: number): NormalizedHoliday[] {
  return parseCSVHolidays(RAW_HOLIDAYS_CSV, year);
}
