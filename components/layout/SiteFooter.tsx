import { SITE } from "@/lib/site";
import { GitHubIcon, LinkedInIcon, PortfolioIcon } from "./icons";
import { SharonDrawing } from "./SharonDrawing";

const PROFILE_LINKS = [
  { href: SITE.author.github, label: "GitHub", Icon: GitHubIcon },
  { href: SITE.author.linkedin, label: "LinkedIn", Icon: LinkedInIcon },
  { href: SITE.author.portfolio, label: "Portfolio", Icon: PortfolioIcon },
];

/**
 * The home page's footer: links back to CKWrik, the source code, data credits, and Sharon's
 * drawing.
 */
export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-linear-to-t from-[#03234a] to-black/80 px-6 py-8 text-sm text-neutral-300 sm:px-8 lg:px-12">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
        <div className="flex flex-col items-center gap-3 sm:items-start">
          <p>
            Made by <span className="font-semibold text-white">{SITE.author.name}</span>
          </p>
          <ul className="flex gap-5">
            {PROFILE_LINKS.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${SITE.author.name} on ${label}`}
                  title={label}
                  className="block text-sky-400 transition-colors hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300"
                >
                  <Icon className="size-7" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center gap-2 text-center sm:items-end sm:text-right">
            <a
              href={SITE.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
            >
              <GitHubIcon className="size-4" />
              Source code on GitHub
            </a>
            <p className="text-xs text-neutral-400">
              Map data:{" "}
              <a
                href="https://www.naturalearthdata.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-2 hover:underline"
              >
                Natural Earth
              </a>{" "}
              · Flags:{" "}
              <a
                href="https://github.com/lipis/flag-icons"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-2 hover:underline"
              >
                flag-icons
              </a>
            </p>
          </div>
          <SharonDrawing />
        </div>
      </div>
    </footer>
  );
}
