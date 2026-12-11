import type { Metadata } from "next";

import { env } from "@/lib/env";
import { ABUSE_REPORT_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy & terms",
  description:
    "What NEXA stores, how long, the rules for using it, and how to report an abusive short link.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Privacy &amp; terms
      </h1>
      <p className="mt-3 text-muted-foreground">
        NEXA is a small set of free tools. There are no accounts, no cookies and
        no analytics or advertising trackers.
      </p>

      <section aria-labelledby="files" className="mt-10 space-y-3">
        <h2 id="files" className="text-xl font-semibold">
          Your files
        </h2>
        <p>
          Images and PDFs you upload to Image to PDF or Merge PDF are stored on
          our server only while they are being processed, and deleted as soon as
          your request ends, whether it succeeded or not. The finished PDF is
          sent straight to your browser and not kept. Nobody looks at your
          files.
        </p>
      </section>

      <section aria-labelledby="links" className="mt-10 space-y-3">
        <h2 id="links" className="text-xl font-semibold">
          Short links
        </h2>
        <p>
          For each short link we store its ending, the address it points to and
          when it was created. Short links are public: anyone who has one can
          open it. They are kept until they are removed, so don&apos;t shorten
          addresses that contain private information.
        </p>
      </section>

      <section aria-labelledby="logs" className="mt-10 space-y-3">
        <h2 id="logs" className="text-xl font-semibold">
          Technical logs
        </h2>
        <p>
          To keep the service running, the server logs technical details of each
          request: the time, the address requested, the result, file sizes and
          processing time. Logs never contain file contents. Your IP address is
          used briefly to limit how many requests one person can send, and is
          not written to the logs. Logs are deleted automatically as new ones
          come in. The service runs on Amazon Web Services in the United States.
        </p>
      </section>

      <section aria-labelledby="rules" className="mt-10 space-y-3">
        <h2 id="rules" className="text-xl font-semibold">
          Rules
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Don&apos;t use NEXA for phishing, malware, spam, scams or anything
            illegal.
          </li>
          <li>
            Don&apos;t upload files you aren&apos;t allowed to share or process.
          </li>
          <li>Short links that break these rules are disabled.</li>
        </ul>
        <p>
          NEXA is provided as is, without any warranty. It may be unavailable at
          times, and features can change.
        </p>
      </section>

      <section aria-labelledby="report" className="mt-10 space-y-3">
        <h2 id="report" className="text-xl font-semibold">
          Report an abusive short link
        </h2>
        <p>
          <a
            href={ABUSE_REPORT_URL}
            className="font-medium underline underline-offset-4"
            rel="noopener"
          >
            Open a report on GitHub
          </a>{" "}
          (a free GitHub account is needed). Include the short link&apos;s
          ending, for example{" "}
          <code>{new URL(env.shortLinkUrl).host}/abc1234</code>, and why it is
          harmful. Reports are public, so you don&apos;t need to paste the
          harmful address itself, and please don&apos;t include personal
          information.
        </p>
      </section>
    </div>
  );
}
