import Link from "next/link";
import { buttonClass } from "./ui";

export const JoinFirst = () => (
  <div className="space-y-4 pt-6">
    <h1 className="text-2xl font-bold">Please join first</h1>
    <p>Choose your organisation to see where help is needed.</p>
    <Link href="/org/join" className={buttonClass()}>
      Join
    </Link>
  </div>
);
