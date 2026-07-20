/**
 * PrivacyPolicy — AttendX
 * Renders the full Privacy Policy inside the shared LegalModalBase.
 */

import { LegalModalBase, type LegalSection } from "./LegalModalBase";

// ─── Document content ─────────────────────────────────────────────────────────

const SECTIONS: LegalSection[] = [
  {
    blocks: [
      { type: "meta", text: "Effective Date: July 8, 2026  •  Last Updated: July 8, 2026" },
      { type: "p",    text: "Welcome to AttendX. Your privacy is important to us. This Privacy Policy explains how AttendX collects, stores, and protects your information when you use our application." },
      { type: "p",    text: "By using AttendX, you agree to the practices described in this Privacy Policy." },
    ],
  },
  {
    heading: "1. About AttendX",
    blocks: [
      { type: "p",  text: "AttendX is an attendance management application designed primarily for:" },
      { type: "ul", items: ["Class Representatives", "Faculty", "Students", "Educational Institutions"] },
      { type: "p",  text: "Its purpose is to simplify attendance recording, management, analytics, and reporting." },
    ],
  },
  {
    heading: "2. Information We Collect",
    blocks: [
      { type: "p",  text: "AttendX may store the following information locally or through authorized cloud services." },
      { type: "p",  text: "User Information" },
      { type: "ul", items: ["Full Name", "Email Address", "Profile Photo (optional)", "College/Class Information", "Department", "Semester", "Roll Number", "Registration Number"] },
      { type: "p",  text: "Student Information" },
      { type: "ul", items: ["Student Name", "Roll Number", "Register Number", "Attendance Records", "Contact Information (if entered)", "Profile Photos (optional)"] },
      { type: "p",  text: "Security Information" },
      { type: "ul", items: ["Account Password (encrypted)", "PIN (encrypted)", "Pattern Lock (encrypted)", "Security Question", "Security Answer (encrypted)"] },
    ],
  },
  {
    heading: "3. Device Information",
    blocks: [
      { type: "p",  text: "AttendX may access:" },
      { type: "ul", items: ["Device type", "Operating System", "Browser information", "Screen resolution", "Theme preference", "Network status (Online/Offline)"] },
      { type: "p",  text: "This information is used only to improve application performance and compatibility." },
    ],
  },
  {
    heading: "4. Data Storage",
    blocks: [
      { type: "p",  text: "AttendX stores data securely. Depending on your configuration, data may be stored using:" },
      { type: "ul", items: ["Local Storage", "IndexedDB", "Secure Browser Storage", "Future Cloud Sync Services (if enabled)"] },
      { type: "p",  text: "Passwords, PINs, and sensitive credentials are never stored in plain text." },
    ],
  },
  {
    heading: "5. Offline Support",
    blocks: [
      { type: "p",  text: "AttendX supports offline functionality. When offline:" },
      { type: "ul", items: ["Attendance can still be recorded.", "Data remains stored securely on your device.", "Automatic synchronization occurs once an internet connection is available."] },
    ],
  },
  {
    heading: "6. Analytics",
    blocks: [
      { type: "p",  text: "AttendX may generate attendance analytics such as:" },
      { type: "ul", items: ["Attendance Percentage", "Daily Attendance", "Weekly Attendance", "Monthly Reports", "Faculty-wise Statistics", "Attendance Distribution"] },
      { type: "p",  text: "These analytics are generated from attendance records and are not shared with third parties." },
    ],
  },
  {
    heading: "7. Permissions",
    blocks: [
      { type: "p",  text: "AttendX may request permission to access:" },
      { type: "ul", items: ["Camera (QR Code Scanner)", "Storage (Import/Export)", "Notifications", "Network Status", "Device Orientation (Gyroscope effects)"] },
      { type: "p",  text: "Permissions are only used for their intended functionality." },
    ],
  },
  {
    heading: "8. Security",
    blocks: [
      { type: "p",  text: "We use multiple security measures, including:" },
      { type: "ul", items: ["Password Encryption", "PIN Protection", "Pattern Lock", "Auto Logout", "Session Timeout", "Authentication Verification"] },
      { type: "p",  text: "These features help protect your account from unauthorized access." },
    ],
  },
  {
    heading: "9. Data Sharing",
    blocks: [
      { type: "p",  text: "AttendX does not sell, rent, or trade your personal information. Your information is never shared with third parties unless:" },
      { type: "ul", items: ["Required by law", "You explicitly authorize it", "It is necessary to provide optional cloud services"] },
    ],
  },
  {
    heading: "10. Your Rights",
    blocks: [
      { type: "p",  text: "You have the right to:" },
      { type: "ul", items: ["View your data", "Edit your information", "Delete your account data", "Export attendance records", "Reset your credentials", "Clear locally stored data"] },
    ],
  },
  {
    heading: "11. Children's Privacy",
    blocks: [
      { type: "p", text: "AttendX is intended for educational use. We do not knowingly collect personal information from children without appropriate authorization from the educational institution or guardian where required." },
    ],
  },
  {
    heading: "12. Data Retention",
    blocks: [
      { type: "p",  text: "Your data remains stored until:" },
      { type: "ul", items: ["You delete it,", "You uninstall the application and clear its storage, or", "Your institution requests its removal (where applicable)."] },
    ],
  },
  {
    heading: "13. Cookies and Local Storage",
    blocks: [
      { type: "p",  text: "AttendX may use browser storage technologies to:" },
      { type: "ul", items: ["Keep you signed in", "Save preferences", "Store attendance data", "Improve performance", "Remember app settings"] },
      { type: "p",  text: "No advertising or tracking cookies are used." },
    ],
  },
  {
    heading: "14. Third-Party Services",
    blocks: [
      { type: "p",  text: "AttendX may integrate trusted third-party services for features such as:" },
      { type: "ul", items: ["Authentication", "Cloud synchronization", "QR code processing", "AI-powered assistance", "Analytics visualization"] },
      { type: "p",  text: "Each third-party service is subject to its own privacy policy." },
    ],
  },
  {
    heading: "15. AI Assistant",
    blocks: [
      { type: "p", text: "AttendX includes an AI Assistant to enhance the user experience. Information you submit to the AI Assistant is used only to process your requests and improve in-app functionality. Users should avoid sharing sensitive personal or confidential information in AI conversations." },
    ],
  },
  {
    heading: "16. Changes to This Privacy Policy",
    blocks: [
      { type: "p", text: "We may update this Privacy Policy from time to time to reflect improvements, new features, legal requirements, or security updates. The \"Last Updated\" date will always indicate the latest revision." },
    ],
  },
  {
    heading: "17. Contact",
    blocks: [
      { type: "p",  text: "If you have any questions regarding this Privacy Policy, you may contact:" },
      { type: "ul", items: ["Developer: Boobesh J", "Project: AttendX", "GitHub: https://github.com/boobesh3112"] },
    ],
  },
  {
    heading: "18. Consent",
    blocks: [
      { type: "p", text: "By creating an AttendX account or using the application, you acknowledge that you have read, understood, and agreed to this Privacy Policy." },
    ],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface PrivacyPolicyProps {
  open:    boolean;
  onClose: () => void;
}

export function PrivacyPolicy({ open, onClose }: PrivacyPolicyProps) {
  return (
    <LegalModalBase
      open={open}
      onClose={onClose}
      title="Privacy Policy"
      subtitle="AttendX — Effective July 8, 2026"
      badge="v1.0"
      sections={SECTIONS}
    />
  );
}
