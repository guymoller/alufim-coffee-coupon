"use client";

import { useState } from "react";

import { DEFAULT_DEMO_API_KEY } from "../lib/demoApiKey";

const initialState = {
  kind: "",
  message: "",
  details: null
};

export default function PhoneLookupForm() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const demoApiKey = process.env.NEXT_PUBLIC_DEMO_API_KEY || DEFAULT_DEMO_API_KEY;
  const [result, setResult] = useState(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setResult(initialState);

    try {
      const response = await fetch("/api/check-phone", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${demoApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ phoneNumber })
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || "אירעה שגיאה.");
      }

      setResult({
        kind: payload.allocated ? "success" : "error",
        message: payload.message,
        details: payload
      });
    } catch (error) {
      setResult({
        kind: "error",
        message: error.message || "אירעה שגיאה.",
        details: null
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label htmlFor="phone-number">
          מספר טלפון
          <input
            id="phone-number"
            name="phoneNumber"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="0501234567"
            value={phoneNumber}
            onChange={(event) => setPhoneNumber(event.target.value)}
            required
          />
        </label>
        <label htmlFor="api-key">
          API Key לדמו
          <input
            id="api-key"
            name="apiKey"
            type="text"
            dir="ltr"
            value={demoApiKey}
            readOnly
          />
        </label>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "שולח בקשת API..." : "שלח בקשת API"}
        </button>
      </form>
      <p className="hint">
        הטופס הזה הוא רק הדגמה: הוא שולח בקשת `POST` עם `Authorization: Bearer`
        ומציג את תשובת ה-API כפי שתיראה בזרימה headless.
      </p>
      {result.message ? (
        <div className={`result ${result.kind === "success" ? "success" : "error"}`}>
          <div>{result.message}</div>
          {result.details ? (
            <div className="result-details">
              <div>
                <strong>Coupon URL:</strong> {result.details.couponUrl || "-"}
              </div>
              <div>
                <strong>Allocated phone:</strong> {result.details.phoneNumber || "-"}
              </div>
              <div>
                <strong>Allocations count:</strong> {result.details.allocationCount ?? 0}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
