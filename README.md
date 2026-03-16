# Alufim Coffee Coupon

Minimal first phase for the coffee coupon project.

## What it does

- shows a form for entering a phone number
- sends a demo bearer-authenticated API request
- checks whether the number exists in the eligible members Google Sheet
- reads only the phone-number column from the eligibility sheet
- when the number is eligible, writes it into column `B` of the first unused coupon row in the coupon-usage sheet
- returns the coupon URL, the allocated phone number, and the total allocation count for that phone number

## Setup

1. Make sure the Google Sheet is shared with:
   `alufim@alufim-490408.iam.gserviceaccount.com`
2. Make sure the coupon-usage sheet is also shared with the same service account with edit access.
3. Copy `.env.example` to `.env.local` if you want to override defaults.
4. Install dependencies with `npm install`.
5. Start the app with `npm run dev`.

## Notes

- The default eligibility range is `Sheet1!A:A`, which reads only column `A` from the phone-number tab shown in the current master sheet.
- The default coupon range is `Sheet1!A:B`, where column `A` is the coupon URL and column `B` is the allocated phone number.
- The demo form sends `Authorization: Bearer <API key>` so it behaves like a real headless client.
- The API key is intentionally visible in the browser because this page is only a demo client. In the final headless flow, keep the bearer token outside the browser.
- The coupon allocation is intentionally simple for now and is not protected against two simultaneous requests claiming the same row.
- The app normalizes values like `+972...`, spaces, and dashes before comparing.
