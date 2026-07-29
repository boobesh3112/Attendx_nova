import { format } from "date-fns";

export interface AttendanceEmailOptions {
  dateStr: string;
  className: string;
  department?: string;
  semester?: string;
  section?: string;
  collegeName?: string;
  tutorName?: string;
  tutorEmail?: string;
  senderName?: string;
  senderRole?: string;
  students: any[];
  attendanceMap: Record<string, "present" | "absent" | "onduty" | "leave" | "other">;
  currentPeriodName?: string;
  currentSubject?: string;
}

export function generateAttendanceReportEmail(options: AttendanceEmailOptions) {
  const {
    dateStr,
    className,
    department,
    semester,
    section,
    collegeName,
    tutorName,
    tutorEmail,
    senderName,
    senderRole,
    students,
    attendanceMap,
    currentPeriodName,
    currentSubject,
  } = options;

  const formattedDate = format(new Date(dateStr), "dd MMMM yyyy");
  const classDisplayName = className || [department, semester ? `Sem ${semester}` : "", section ? `Sec ${section}` : ""].filter(Boolean).join(" - ") || "Class";

  const totalCount = students.length;
  let presentCount = 0;
  let absentCount = 0;
  let onDutyCount = 0;

  const absentStudents: Array<{ name: string; rollNo: string; regNo?: string }> = [];
  const onDutyStudents: Array<{ name: string; rollNo: string; regNo?: string }> = [];

  students.forEach((student) => {
    const status = attendanceMap[student.id];
    if (status === "present") {
      presentCount++;
    } else if (status === "absent") {
      absentCount++;
      absentStudents.push({ name: student.name, rollNo: student.rollNo, regNo: student.registerNo || student.regNo });
    } else if (status === "onduty") {
      onDutyCount++;
      onDutyStudents.push({ name: student.name, rollNo: student.rollNo, regNo: student.registerNo || student.regNo });
    }
  });

  const markedTotal = presentCount + absentCount + onDutyCount;
  const attendancePct = markedTotal > 0 ? Math.round(((presentCount + onDutyCount) / markedTotal) * 100) : 0;

  const subject = `Daily Attendance Report — ${classDisplayName} — ${formattedDate}`;

  const greetingName = tutorName ? `Dear ${tutorName},` : "Dear Faculty / Class Coordinator,";
  const nowTime = format(new Date(), "p, dd MMM yyyy");
  const senderDisplay = senderName || "Class Representative";
  const roleDisplay = senderRole || "Class Representative";

  // Plain text fallback
  let plainText = `${greetingName}\n\nHere is the daily attendance summary for ${classDisplayName} (${formattedDate}):\n\n`;
  plainText += `Total Students: ${totalCount}\nPresent: ${presentCount}\nAbsent: ${absentCount}\nOn Duty: ${onDutyCount}\nAttendance Rate: ${attendancePct}%\n\n`;
  if (absentStudents.length > 0) {
    plainText += `ABSENT STUDENTS (${absentStudents.length}):\n`;
    absentStudents.forEach((s, idx) => {
      plainText += `${idx + 1}. ${s.name} (${s.rollNo})\n`;
    });
    plainText += `\n`;
  }
  if (onDutyStudents.length > 0) {
    plainText += `ON DUTY STUDENTS (${onDutyStudents.length}):\n`;
    onDutyStudents.forEach((s, idx) => {
      plainText += `${idx + 1}. ${s.name} (${s.rollNo})\n`;
    });
    plainText += `\n`;
  }
  plainText += `Regards,\n${senderDisplay} — ${roleDisplay}, ${classDisplayName}\nSent via AttendX Nova`;

  // HTML Template with strict table layout and inline CSS
  const htmlContent = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f3f4f6; padding: 20px 10px;">
    <tr>
      <td align="center">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.08);">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 32px 28px; text-align: left;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <span style="display: inline-block; background-color: rgba(255,255,255,0.2); color: #ffffff; font-size: 11px; font-weight: 700; text-transform: uppercase; tracking: 1px; padding: 4px 10px; border-radius: 20px; margin-bottom: 12px;">AttendX Nova Report</span>
                    <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">Daily Attendance Summary</h1>
                    <p style="margin: 6px 0 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">${classDisplayName} &bull; ${formattedDate}</p>
                    ${collegeName ? `<p style="margin: 4px 0 0 0; color: rgba(255,255,255,0.7); font-size: 12px;">${collegeName}</p>` : ""}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 28px 28px 16px 28px;">
              <p style="margin: 0 0 16px 0; font-size: 15px; color: #1f2937; font-weight: 600;">${greetingName}</p>
              <p style="margin: 0 0 24px 0; font-size: 14px; color: #4b5563; line-height: 1.5;">
                Below is the official attendance status report for <strong>${classDisplayName}</strong> recorded on <strong>${formattedDate}</strong>${currentSubject ? ` for <em>${currentSubject} (${currentPeriodName || 'Current Period'})</em>` : ''}.
              </p>

              <!-- Stat Badges Row -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom: 28px;">
                <tr>
                  <td width="24%" align="center" style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 12px 6px;">
                    <span style="display: block; font-size: 20px; font-weight: 800; color: #059669;">${presentCount}</span>
                    <span style="font-size: 11px; font-weight: 600; color: #047857; text-transform: uppercase; margin-top: 2px;">Present</span>
                  </td>
                  <td width="4%"></td>
                  <td width="24%" align="center" style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 12px 6px;">
                    <span style="display: block; font-size: 20px; font-weight: 800; color: #dc2626;">${absentCount}</span>
                    <span style="font-size: 11px; font-weight: 600; color: #b91c1c; text-transform: uppercase; margin-top: 2px;">Absent</span>
                  </td>
                  <td width="4%"></td>
                  <td width="20%" align="center" style="background-color: #fffbeeb; border: 1px solid #fde68a; border-radius: 12px; padding: 12px 6px;">
                    <span style="display: block; font-size: 20px; font-weight: 800; color: #d97706;">${onDutyCount}</span>
                    <span style="font-size: 11px; font-weight: 600; color: #b45309; text-transform: uppercase; margin-top: 2px;">On Duty</span>
                  </td>
                  <td width="4%"></td>
                  <td width="20%" align="center" style="background-color: #f3e8ff; border: 1px solid #ddd6fe; border-radius: 12px; padding: 12px 6px;">
                    <span style="display: block; font-size: 20px; font-weight: 800; color: #7c3aed;">${attendancePct}%</span>
                    <span style="font-size: 11px; font-weight: 600; color: #6d28d9; text-transform: uppercase; margin-top: 2px;">Rate</span>
                  </td>
                </tr>
              </table>

              <!-- Absent Students Section -->
              ${
                absentStudents.length > 0
                  ? `
                <div style="margin-bottom: 24px;">
                  <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #991b1b; text-transform: uppercase; letter-spacing: 0.5px;">
                    Absent Students (${absentStudents.length})
                  </h3>
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                    <thead>
                      <tr style="background-color: #f9fafb;">
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #6b7280; border-bottom: 1px solid #e5e7eb; width: 10%;">#</th>
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #6b7280; border-bottom: 1px solid #e5e7eb; width: 60%;">Student Name</th>
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #6b7280; border-bottom: 1px solid #e5e7eb; width: 30%;">Roll No</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${absentStudents
                        .map(
                          (student, idx) => `
                        <tr style="background-color: ${idx % 2 === 0 ? "#ffffff" : "#f9fafb"};">
                          <td style="padding: 10px 12px; font-size: 13px; color: #6b7280; border-bottom: ${idx === absentStudents.length - 1 ? "none" : "1px solid #f3f4f6"};">${idx + 1}</td>
                          <td style="padding: 10px 12px; font-size: 13px; font-weight: 600; color: #111827; border-bottom: ${idx === absentStudents.length - 1 ? "none" : "1px solid #f3f4f6"};">${student.name}</td>
                          <td style="padding: 10px 12px; font-size: 13px; color: #374151; border-bottom: ${idx === absentStudents.length - 1 ? "none" : "1px solid #f3f4f6"};">${student.rollNo}</td>
                        </tr>
                      `
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
                  : `
                <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 14px 16px; margin-bottom: 24px;">
                  <p style="margin: 0; font-size: 13px; font-weight: 600; color: #047857;">&check; Great news! 100% Attendance recorded today. No absentees.</p>
                </div>
              `
              }

              <!-- On Duty Students Section -->
              ${
                onDutyStudents.length > 0
                  ? `
                <div style="margin-bottom: 24px;">
                  <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px;">
                    On Duty Students (${onDutyStudents.length})
                  </h3>
                  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
                    <thead>
                      <tr style="background-color: #fffbeeb;">
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #92400e; border-bottom: 1px solid #fde68a; width: 10%;">#</th>
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #92400e; border-bottom: 1px solid #fde68a; width: 60%;">Student Name</th>
                        <th align="left" style="padding: 10px 12px; font-size: 12px; font-weight: 700; color: #92400e; border-bottom: 1px solid #fde68a; width: 30%;">Roll No</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${onDutyStudents
                        .map(
                          (student, idx) => `
                        <tr style="background-color: ${idx % 2 === 0 ? "#ffffff" : "#fffbeb"};">
                          <td style="padding: 10px 12px; font-size: 13px; color: #78350f; border-bottom: ${idx === onDutyStudents.length - 1 ? "none" : "1px solid #fef3c7"};">${idx + 1}</td>
                          <td style="padding: 10px 12px; font-size: 13px; font-weight: 600; color: #111827; border-bottom: ${idx === onDutyStudents.length - 1 ? "none" : "1px solid #fef3c7"};">${student.name}</td>
                          <td style="padding: 10px 12px; font-size: 13px; color: #451a03; border-bottom: ${idx === onDutyStudents.length - 1 ? "none" : "1px solid #fef3c7"};">${student.rollNo}</td>
                        </tr>
                      `
                        )
                        .join("")}
                    </tbody>
                  </table>
                </div>
              `
                  : ""
              }

              <!-- Sign-off -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top: 24px; border-top: 1px solid #f3f4f6; padding-top: 20px;">
                <tr>
                  <td>
                    <p style="margin: 0; font-size: 14px; font-weight: 600; color: #1f2937;">Regards,</p>
                    <p style="margin: 4px 0 0 0; font-size: 14px; font-weight: 700; color: #4f46e5;">${senderDisplay}</p>
                    <p style="margin: 2px 0 0 0; font-size: 12px; color: #6b7280;">${roleDisplay} &bull; ${classDisplayName}</p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer Band -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 28px; border-top: 1px solid #e5e7eb; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #9ca3af;">Automated Daily Attendance Report &bull; Sent via <strong>AttendX Nova</strong></p>
              <p style="margin: 4px 0 0 0; font-size: 11px; color: #d1d5db;">Generated on ${nowTime}</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject,
    plainText,
    htmlContent,
    tutorEmail,
    tutorName,
    summaryStats: {
      total: totalCount,
      present: presentCount,
      absent: absentCount,
      onDuty: onDutyCount,
      percentage: attendancePct,
    },
  };
}
