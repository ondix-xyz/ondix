import { Btn } from "@/components/site/Btn";

export default function NotFound() {
  return (
    <section className="hero py-28">
      <div className="wrap relative">
        <p className="label lime">[404]</p>
        <h1 className="h1 mt-5">
          No claim at <span className="px lime">this address</span>
        </h1>
        <div className="mt-8 flex">
          <Btn href="/claims" variant="solid">Open the registry</Btn>
        </div>
      </div>
    </section>
  );
}
