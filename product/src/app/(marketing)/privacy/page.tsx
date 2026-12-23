import type { Metadata } from "next";
import { LegalDraftNotice } from "@/components/marketing/legal";
import { LEGAL, SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-180 flex-col gap-4 px-4 py-12">
      <h1 className="text-title">Privacy policy</h1>
      <LegalDraftNotice />
      <p>
        {SITE_NAME} is run by {LEGAL.entity}. This policy explains what we collect, why, and the
        choices you have. Contact: {LEGAL.email}.
      </p>

      <h2 className="text-section">What we collect</h2>
      <ul className="list-disc pl-6">
        <li>
          Account details: your name, email address and password (stored securely, never readable by
          us).
        </li>
        <li>
          Your couple details: your couple&rsquo;s name, whether you&rsquo;re dating or married, and
          the date it started.
        </li>
        <li>
          Your daily-scripture choice (Christian, Muslim or none). This can reveal your religion, so
          we use it only to choose your daily verse.
        </li>
        <li>What you write and upload: entries, photos, notes, plans and comments.</li>
        <li>
          If you plan a wedding: the names and contact details of the guests you add, and the
          answers they give on their invitation page. Guests only ever see their own invitation.
        </li>
        <li>
          If you turn on phone notifications: a technical address for your device so we can send
          them.
        </li>
        <li>
          Billing records from our payment provider (we never see or store your full card number).
        </li>
        <li>Basic technical data needed to run the service, such as when you sign in.</li>
      </ul>

      <h2 className="text-section">How we use it</h2>
      <ul className="list-disc pl-6">
        <li>To run your private space and keep it secure.</li>
        <li>
          To bill your subscription and send service emails (sign-up, invites, receipts, password
          resets).
        </li>
        <li>
          Only if you opt in: to email you about new features and products. You can switch this off
          any time in Settings, or with the unsubscribe link in any such email.
        </li>
      </ul>
      <p>
        <strong className="font-semibold">We never</strong> read your diary for marketing, sell your
        personal data, show ads, or use your religion for marketing.
      </p>

      <h2 className="text-section">Who can see your space</h2>
      <p>
        Only the two people in your couple. Our small support team can see your account details
        (name, email, country, plan) and how many entries, photos and other items you have, so we
        can help when something goes wrong, but never what you write or upload. Photo location data
        is removed on your device before upload, and photos are stored privately: each one opens
        only through a link signed by our server for your couple. Our service providers process data
        on our behalf under contract: Vercel (hosting), Supabase (database and sign-in), Cloudinary
        (photo storage), Stripe (payments) and our email provider. Some of them store data outside
        your country.
      </p>

      <h2 className="text-section">Your rights</h2>
      <p>
        You can download a copy of everything in your space at any time (Settings → Download our
        data), and delete your account yourself (Settings → Delete my account). For anything else,
        such as a correction, email {LEGAL.email} from the address you signed up with. If your
        partner deletes their account, your own copy of your shared space stays with you.
      </p>

      <h2 className="text-section">How long we keep it</h2>
      <p>
        While your account is open. If a trial or subscription ends and isn&rsquo;t renewed, your
        space becomes read-only: nothing is deleted, and you can still read and download it. When
        you delete your account, your details are removed straight away; if you were the last member
        of your couple, the shared space and its photo files are deleted too. Billing records are
        kept as long as tax law requires.
      </p>
    </article>
  );
}
