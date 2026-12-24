import Link from "next/link";
import { buttonClass, Ur } from "@/components/ui";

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
      <nav className="mt-10 flex flex-wrap gap-x-6 border-t-2 border-ink/10 pt-4">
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
