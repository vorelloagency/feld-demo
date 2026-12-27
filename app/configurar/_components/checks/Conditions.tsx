import { checks } from "@/content";
import { CONDITIONS } from "@/lib/domain/conditions";

const copy = checks.conditions;

/** Todo a la vista: nadie tiene que tocar nada para saber qué pasa si aparece un píxel muerto. */
export function Conditions() {
  return (
    <section id="condiciones" aria-labelledby="condiciones-titulo" className="border-t border-line bg-white">
      <div className="page py-[clamp(4rem,8vw,7rem)]">
        <h2 id="condiciones-titulo" className="title text-title-2">
          {copy.title}
        </h2>

        <dl className="mt-8">
          {CONDITIONS.map(({ id, title, summary, detail }) => (
            <div
              key={id}
              className="grid gap-x-8 gap-y-1 border-t border-line py-5 lg:grid-cols-[12rem_minmax(0,1.3fr)_minmax(0,1fr)] lg:items-baseline"
            >
              <dt className="title text-title-3">{title}</dt>
              <dd className="text-lead">{summary}</dd>
              <dd className="text-soft">{detail}</dd>
            </div>
          ))}
        </dl>

        <p className="border-t border-line pt-5 text-soft">{copy.notice}</p>
      </div>
    </section>
  );
}
