import "./globals.css";

export const metadata = {
  title: "Coffee Coupon Demo API",
  description: "Demo client for the bearer-authenticated coffee coupon allocation API."
};

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
