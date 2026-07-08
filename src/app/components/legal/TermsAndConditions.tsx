/**
 * TermsAndConditions — AttendX
 * Renders the full Terms & Conditions inside the shared LegalModalBase.
 */

import { LegalModalBase, type LegalSection } from "./LegalModalBase";

// ─── Document content ─────────────────────────────────────────────────────────

const SECTIONS: LegalSection[] = [
  {
    blocks: [
      { type: "meta", text: "Last Updated: July 2026" },
      { type: "p",    text: "Welcome to AttendX. By accessing or using AttendX, you agree to comply with these Terms and Conditions. If you do not agree with these terms, please do not use the application." },
    ],
  },
  {
    heading: "1. Acceptance of Terms",
    blocks: [
      { type: "p", text: "By creating an account or using AttendX, you agree to be legally bound by these Terms and all applicable laws and regulations." },
    ],
  },
  {
    heading: "2. Purpose of AttendX",
    blocks: [
      { type: "p", text: "AttendX is an attendance management application designed to help students, class representatives, faculty members, and educational institutions manage attendance records efficiently." },
    ],
  },
  {
    heading: "3. User Accounts",
    blocks: [
      { type: "p",  text: "You are responsible for:" },
      { type: "ul", items: ["Providing accurate information during registration.", "Keeping your password, PIN, or Pattern Lock secure.", "Maintaining the confidentiality of your login credentials.", "All activities performed using your account."] },
      { type: "p",  text: "You must notify us immediately if you suspect unauthorized access." },
    ],
  },
  {
    heading: "4. Acceptable Use",
    blocks: [
      { type: "p",  text: "Users agree not to:" },
      { type: "ul", items: ["Attempt unauthorized access to any account or system.", "Modify or manipulate attendance records dishonestly.", "Reverse engineer or exploit the application.", "Upload malicious software or harmful content.", "Interfere with the operation of AttendX."] },
      { type: "p",  text: "Violation of these rules may result in account suspension or termination." },
    ],
  },
  {
    heading: "5. Attendance Records",
    blocks: [
      { type: "p", text: "Attendance data entered into AttendX is the responsibility of the authorized user. AttendX does not guarantee the accuracy of manually entered information." },
    ],
  },
  {
    heading: "6. Data Storage",
    blocks: [
      { type: "p", text: "AttendX stores user preferences and attendance information locally and/or securely in cloud storage depending on the selected features. Users are responsible for maintaining backups when exporting data." },
    ],
  },
  {
    heading: "7. Security",
    blocks: [
      { type: "p",  text: "AttendX includes security features such as:" },
      { type: "ul", items: ["Password Authentication", "PIN Protection", "Pattern Lock", "Biometric Authentication (supported devices)", "Auto Logout", "Session Protection"] },
      { type: "p",  text: "Users should enable these features to improve account security." },
    ],
  },
  {
    heading: "8. AI Assistant",
    blocks: [
      { type: "p",  text: "AttendX may include AI-powered assistance to improve productivity. The AI assistant:" },
      { type: "ul", items: ["May generate suggestions.", "May occasionally produce inaccurate responses.", "Should not be relied upon for official institutional decisions."] },
      { type: "p",  text: "Users should verify important information independently." },
    ],
  },
  {
    heading: "9. Intellectual Property",
    blocks: [
      { type: "p",  text: "All application content, including:" },
      { type: "ul", items: ["UI Design", "Icons", "Animations", "Logos", "Source Code", "Branding", "Graphics"] },
      { type: "p",  text: "are owned by AttendX or their respective licensors unless otherwise stated. Unauthorized copying or redistribution is prohibited." },
    ],
  },
  {
    heading: "10. Third-Party Services",
    blocks: [
      { type: "p",  text: "AttendX may use trusted third-party services including:" },
      { type: "ul", items: ["Authentication Providers", "Cloud Storage", "Analytics", "AI Services", "Notification Services"] },
      { type: "p",  text: "Use of these services is subject to their respective terms and privacy policies." },
    ],
  },
  {
    heading: "11. Software Updates",
    blocks: [
      { type: "p",  text: "AttendX may receive updates that:" },
      { type: "ul", items: ["Improve security", "Fix bugs", "Add new features", "Enhance performance"] },
      { type: "p",  text: "Some updates may be mandatory to continue using the application." },
    ],
  },
  {
    heading: "12. Limitation of Liability",
    blocks: [
      { type: "p",  text: "AttendX is provided on an \"AS IS\" and \"AS AVAILABLE\" basis. We are not responsible for:" },
      { type: "ul", items: ["Data loss", "Device failures", "Network interruptions", "Service outages", "Incorrect attendance records entered by users", "Damages arising from misuse of the application"] },
    ],
  },
  {
    heading: "13. Termination",
    blocks: [
      { type: "p",  text: "We reserve the right to suspend or terminate access if users:" },
      { type: "ul", items: ["Violate these Terms.", "Misuse the application.", "Engage in fraudulent activities.", "Attempt unauthorized access."] },
    ],
  },
  {
    heading: "14. Privacy",
    blocks: [
      { type: "p", text: "Your use of AttendX is also governed by our Privacy Policy. Please review the Privacy Policy to understand how your information is collected, used, and protected." },
    ],
  },
  {
    heading: "15. Changes to Terms",
    blocks: [
      { type: "p", text: "We may update these Terms and Conditions at any time. Significant changes will be reflected by updating the \"Last Updated\" date. Continued use of AttendX after changes constitutes acceptance of the revised Terms." },
    ],
  },
  {
    heading: "16. Disclaimer",
    blocks: [
      { type: "p", text: "AttendX is intended as an educational attendance management tool. It is not affiliated with or endorsed by any educational institution unless explicitly stated." },
    ],
  },
  {
    heading: "17. Governing Law",
    blocks: [
      { type: "p", text: "These Terms shall be governed by and interpreted in accordance with the laws of India, without regard to conflict of law principles." },
    ],
  },
  {
    heading: "18. Contact",
    blocks: [
      { type: "p",  text: "For questions, feedback, or support regarding these Terms and Conditions, please contact:" },
      { type: "ul", items: ["Developer: Boobesh J", "Project: AttendX", "GitHub: https://github.com/boobesh3112"] },
    ],
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface TermsAndConditionsProps {
  open:    boolean;
  onClose: () => void;
}

export function TermsAndConditions({ open, onClose }: TermsAndConditionsProps) {
  return (
    <LegalModalBase
      open={open}
      onClose={onClose}
      title="Terms & Conditions"
      subtitle="AttendX — Last Updated July 2026"
      badge="v1.0"
      sections={SECTIONS}
    />
  );
}
