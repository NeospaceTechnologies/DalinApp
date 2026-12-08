import type { Metadata } from "next";
import { LegalDraftNotice } from "@/components/marketing/legal";
import { LEGAL, PLANS, SITE_NAME, TRIAL_DAYS } from "@/lib/constants";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <article className="mx-auto flex max-w-180 flex-col gap-4 px-4 py-12">
      <h1 className="text-title">Terms of service</h1>
      <LegalDraftNotice />
      <p>
        These terms are between you and {LEGAL.entity}, which runs {SITE_NAME}. By creating an
        account you agree to them.
      </p>

      <h2 className="text-section">Who can use {SITE_NAME}</h2>
      <p>
        You must be 18 or older and in a serious relationship or a marriage. Each space is for two
        people: you and your partner. Keep your password to yourself.
      </p>

      <h2 className="text-section">Trial and plans</h2>
      <p>
        New spaces get a {TRIAL_DAYS}-day free trial with no card. After that, a subscription covers
        both partners: Dating ${PLANS.dating.monthly}/month or ${PLANS.dating.yearly}/year, Married
        ${PLANS.married.monthly}/month or ${PLANS.married.yearly}/year, plus any taxes.
        Subscriptions renew automatically until cancelled. If you change from dating to married, the
        new price applies from your next renewal. Without an active plan your space becomes
        read-only; nothing is deleted. Payments are handled by Stripe.
      </p>

      <h2 className="text-section">Your content</h2>
      <p>
        What you write and upload stays yours. You give us only the permission we need to store it
        and show it to you and your partner (and, for wedding invitations, to the guests you send
        them to). Don&rsquo;t upload anything illegal, or anything you don&rsquo;t have the right to
        share. You can download your content or delete your account at any time in Settings.
      </p>

      <h2 className="text-section">Ending</h2>
      <p>
        You can cancel any time; your plan runs to the end of the period you paid for. We may close
        accounts that break these terms. Contact: {LEGAL.email}.
      </p>
    </article>
  );
}
