import { ArtRender } from "@/components/media/ArtRender";
import { global } from "@/content";
import { MODELS } from "@/lib/domain/catalog";
import { FooterLink } from "./FooterLink";
import { Logo } from "./Logo";
import { VorelloLogo } from "./VorelloLogo";
import s from "./footer.module.css";

const STUDIO_URL = "https://vorelloagency.com";
const WIDE = "(min-width: 64rem)";

const copy = global.footer;

const GROUPS = [
  {
    id: "pie-monitores",
    title: copy.models,
    links: MODELS.map(({ id, name }) => ({ href: `/configurar?model=${id}`, label: name })),
  },
  {
    id: "pie-ayuda",
    title: copy.help,
    links: [
      { href: "/comparar", label: copy.compare },
      { href: "/configurar#computadora", label: copy.computer },
      { href: "/configurar?vista=mesa#mesa", label: copy.desk },
      { href: "/configurar#condiciones", label: copy.conditions },
    ],
  },
];

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 12 12" className={s.arrow} aria-hidden="true">
    <path d={d} />
  </svg>
);

/** El pie se lee en la pantalla de un Feld: el 38 Wide y, en ventanas angostas, un 32 en vertical. */
export function SiteFooter() {
  return (
    <footer className="overflow-x-clip print:hidden">
      <div className={`page ${s.layout}`}>
        <div className={s.monitor}>
          <ArtRender
            sources={[{ id: "frente-38-peana", media: WIDE, sizes: "(min-width: 90rem) 92rem, 102vw" }]}
            fallback={{ id: "frente-32-vertical", sizes: "(min-width: 40rem) 29rem, 109vw" }}
            alt=""
            className={s.photo}
          />
          <div className={s.screen}>
            <div className={s.window}>
              <div className={s.intro}>
                <FooterLink href="/" aria-label={global.nav.home} className={s.logo}>
                  <Logo className="h-6 w-auto" />
                </FooterLink>
                <p className={`title ${s.line}`}>{copy.line}</p>
                <div className={s.actions}>
                  <FooterLink href="/configurar" look="button">
                    {global.nav.configure}
                  </FooterLink>
                  <a href="#top" className={s.link}>
                    {copy.top}
                    <Arrow d="M6 11V1.5M2 5.5l4-4 4 4" />
                  </a>
                </div>
              </div>
              <nav aria-label={copy.label} className={s.nav}>
                {GROUPS.map(({ id, title, links }) => (
                  <div key={id}>
                    <p id={id} className="text-soft">
                      {title}
                    </p>
                    <ul aria-labelledby={id}>
                      {links.map(({ href, label }) => (
                        <li key={href}>
                          <FooterLink href={href} className={s.link}>
                            {label}
                          </FooterLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>
            <ArtRender
              sources={[{ id: "papeles", media: WIDE, sizes: "33vw" }]}
              fallback={{ id: "papeles-v", sizes: "(min-width: 40rem) 24rem, 100vw" }}
              alt=""
              className={s.papers}
            />
          </div>
        </div>

        <div className={s.studio}>
          <div>
            <p className="text-soft">{copy.credit}</p>
            <a
              href={STUDIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${copy.studio} ${copy.newTab}`}
              className="mt-3 block w-fit"
            >
              <VorelloLogo className="h-12 w-auto" />
            </a>
            <a href={STUDIO_URL} target="_blank" rel="noopener noreferrer" className={s.link}>
              {copy.portfolio}
              <Arrow d="M2 10 10 2M3.5 2H10v6.5" />
              <span className="sr-only"> {copy.newTab}</span>
            </a>
          </div>
          <div className="max-w-[36rem] text-soft">
            <p>{copy.notice}</p>
            <p className="mt-3">
              <span className="text-black">{copy.holder}</span> {copy.rights}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
