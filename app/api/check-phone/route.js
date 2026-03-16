import { NextResponse } from "next/server";

import { DEFAULT_DEMO_API_KEY } from "../../../lib/demoApiKey";
import { claimNextCoupon, findPhoneNumber } from "../../../lib/googleSheets";
import { normalizeIsraeliPhoneNumber } from "../../../lib/phone";

export const runtime = "nodejs";

function getExpectedApiKey() {
  return process.env.API_BEARER_TOKEN || process.env.NEXT_PUBLIC_DEMO_API_KEY || DEFAULT_DEMO_API_KEY;
}

export async function POST(request) {
  try {
    const authorizationHeader = request.headers.get("authorization");
    const expectedApiKey = getExpectedApiKey();

    if (authorizationHeader !== `Bearer ${expectedApiKey}`) {
      return NextResponse.json(
        {
          exists: false,
          allocated: false,
          couponUrl: null,
          phoneNumber: null,
          allocationCount: 0,
          message: "Unauthorized"
        },
        { status: 401 }
      );
    }

    const { phoneNumber } = await request.json();
    const normalizedPhoneNumber = normalizeIsraeliPhoneNumber(phoneNumber);

    if (!phoneNumber || typeof phoneNumber !== "string") {
      return NextResponse.json(
        {
          exists: false,
          allocated: false,
          couponUrl: null,
          phoneNumber: normalizedPhoneNumber || null,
          allocationCount: 0,
          message: "יש להזין מספר טלפון."
        },
        { status: 400 }
      );
    }

    const exists = await findPhoneNumber(phoneNumber);

    if (!exists) {
      return NextResponse.json({
        exists: false,
        allocated: false,
        couponUrl: null,
        phoneNumber: normalizedPhoneNumber || null,
        allocationCount: 0,
        message: "המספר לא קיים בגיליון הזכאים."
      });
    }

    const allocation = await claimNextCoupon(phoneNumber);

    if (!allocation.ok) {
      if (allocation.reason === "NO_COUPONS_AVAILABLE") {
        return NextResponse.json({
          exists: true,
          allocated: false,
          couponUrl: null,
          phoneNumber: allocation.allocatedPhoneNumber,
          allocationCount: allocation.allocationCount,
          message: "המספר קיים, אבל אין כרגע קופונים פנויים להקצאה."
        });
      }

      return NextResponse.json(
        {
          exists: true,
          allocated: false,
          couponUrl: null,
          phoneNumber: allocation.allocatedPhoneNumber,
          allocationCount: allocation.allocationCount || 0,
          message: "המספר קיים, אבל לא הצלחנו להקצות קופון."
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      exists: true,
      allocated: true,
      allocationCount: allocation.allocationCount,
      couponUrl: allocation.couponUrl,
      phoneNumber: allocation.allocatedPhoneNumber,
      message: `המספר קיים וקופון הוקצה בהצלחה: ${allocation.couponUrl}`
    });
  } catch (error) {
    console.error("Phone check failed", error);

    return NextResponse.json(
      {
        exists: false,
        allocated: false,
        couponUrl: null,
        phoneNumber: null,
        allocationCount: 0,
        message: "לא הצלחנו לבדוק את המספר כרגע."
      },
      { status: 500 }
    );
  }
}
