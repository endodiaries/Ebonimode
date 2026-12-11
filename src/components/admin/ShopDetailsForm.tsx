"use client";

import { useActionState } from "react";
import { saveShopDetails } from "@/app/admin/settings/actions";
import type { FormResult } from "@/lib/admin/server";
import type { SavedContact } from "@/lib/contact";
import { ResultLine } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";
const help = "mt-2 text-base text-ink-soft";

/** The shop's contact details: shown in the header menu, footer, contact page, policies and emails. */
export function ShopDetailsForm({ values }: { values: Required<SavedContact> }) {
  const [state, action, pending] = useActionState(saveShopDetails, initial);
  return (
    <form action={action} className="max-w-2xl space-y-6">
      <div>
        <label htmlFor="sd-email" className={label}>
          Email
        </label>
        <input id="sd-email" name="email" type="email" required maxLength={254} defaultValue={values.email} className="field" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="sd-phone" className={label}>
            Phone, as customers should see it
          </label>
          <input id="sd-phone" name="phone" type="tel" required maxLength={40} defaultValue={values.phone} className="field" />
        </div>
        <div>
          <label htmlFor="sd-whatsapp" className={label}>
            WhatsApp number
          </label>
          <input id="sd-whatsapp" name="whatsapp" inputMode="tel" required maxLength={40} defaultValue={values.whatsapp} className="field tabular-nums" aria-describedby="sd-whatsapp-help" />
          <p id="sd-whatsapp-help" className={help}>
            With the country code and no leading 0, e.g. 2348099454494.
          </p>
        </div>
      </div>
      <div>
        <label htmlFor="sd-address" className={label}>
          Address
        </label>
        <input id="sd-address" name="address" required maxLength={300} defaultValue={values.address} className="field" />
        <p className={help}>Shown on the contact page and in the privacy policy and terms.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="sd-instagram" className={label}>
            Instagram link
          </label>
          <input id="sd-instagram" name="instagram" type="url" maxLength={300} defaultValue={values.instagram} className="field" placeholder="https://www.instagram.com/…" />
        </div>
        <div>
          <label htmlFor="sd-tiktok" className={label}>
            TikTok link
          </label>
          <input id="sd-tiktok" name="tiktok" type="url" maxLength={300} defaultValue={values.tiktok} className="field" placeholder="https://www.tiktok.com/@…" />
        </div>
      </div>
      <p className={help}>Leave a social link empty to hide it.</p>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Saving…" : "Save details"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}
