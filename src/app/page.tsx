import Link from "next/link";
import { buttonClass, Ur } from "@/components/ui";

const STEPS = [
  { title: "Tell it once", text: "The family speaks, adds a photo or types. AI fills in a draft, and the family checks it." },
  { title: "Verify once", text: "A caseworker calls the hospital and checks the case. People decide, never AI." },
  { title: "Fund it together", text: "Organisations see the gap without a name, and each pledges what it can." },
];

export default function Home() {
  return (
    <div className="pt-6">
      <h1 className="text-4xl leading-tight font-bold text-balance">One family. One verified case. Many hands.</h1>
      <p className="mt-4 text-lg">
        Mil Kar lets several welfare organisations fund one family&apos;s treatment together, before the surgery date.
      </p>
      <Link href="/request" className={`${buttonClass()} mt-8 w-full text-xl sm:w-auto`}>
        Madad chahiye <Ur>مدد چاہیے</Ur>
      </Link>

      <ol className="mt-12 divide-y-2 divide-ink/10 border-y-2 border-ink/10">
        {STEPS.map((s) => (
          <li key={s.title} className="py-5">
            <h2 className="text-xl font-bold">{s.title}</h2>
            <p className="mt-1">{s.text}</p>
          </li>
        ))}
      </ol>

      <p className="mt-10 text-2xl leading-snug font-bold text-balance text-action">
        We don&apos;t ask organisations to share their lists. We ask them to share the gap.
      </p>

      <nav className="mt-8 flex flex-wrap gap-x-6">
        <Link href="/staff" className="inline-flex min-h-12 items-center underline underline-offset-4">
          Caseworker login
        </Link>
        <Link href="/org/join" className="inline-flex min-h-12 items-center underline underline-offset-4">
          Join as an organisation
        </Link>
      </nav>
    </div>
  );
}
