import PhoneLookupForm from "../components/PhoneLookupForm";

export default function HomePage() {
  return (
    <main>
      <section className="card">
        <span className="eyebrow">Demo API Client</span>
        <h1>הדמיית קריאת API לקופוני קפה</h1>
        <p className="lead">
          הטופס מדמה לקוח חיצוני שקורא ל-API עם Bearer token. אם המספר נמצא בגיליון
          הזכאים, המערכת מקצה את הקופון הפנוי הבא ומחזירה גם את כתובת הקופון, המספר
          שהוקצה ומספר ההקצאות הכולל לאותו טלפון.
        </p>
        <PhoneLookupForm />
      </section>
    </main>
  );
}
