import type { Metadata } from "next";
import { Children, isValidElement } from "react";
import type { ComponentProps, ReactNode } from "react";
import Article from "./content.mdx";

export const metadata: Metadata = {
  title: "Pricing and hedging | Hedging Lab",
  description: "Plain-language notes on option pricing models and stock hedging strategies.",
};

const chapters = [
  {
    title: "Pricing models",
    id: "pricing-models",
    sections: [
      { title: "Black–Scholes", id: "black-scholes" },
      { title: "Heston", id: "heston" },
    ],
  },
  {
    title: "Hedging strategies",
    id: "hedging-strategies",
    sections: [
      { title: "No hedge", id: "no-hedge" },
      { title: "Fixed stock holding", id: "fixed-stock-holding" },
      { title: "Black–Scholes delta", id: "black-scholes-delta" },
      { title: "Black–Scholes delta with a no-trade band", id: "black-scholes-delta-with-a-no-trade-band" },
      { title: "Heston price delta", id: "heston-price-delta" },
      { title: "Conditional neural hedge", id: "conditional-neural-hedge" },
      { title: "Conditional signature hedge", id: "conditional-signature-hedge" },
      { title: "Frictionless ridge signature benchmark", id: "frictionless-ridge-signature-benchmark" },
    ],
  },
];

function headingText(children: ReactNode): string {
  return Children.toArray(children).map((child) => {
    if (isValidElement<{ children?: ReactNode }>(child)) return headingText(child.props.children);
    return typeof child === "string" || typeof child === "number" ? String(child) : "";
  }).join("");
}

function headingId(children: ReactNode) {
  return headingText(children)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ArticleHeading({ level, children, ...props }: ComponentProps<"h2"> & { level: 2 | 3 }) {
  const Tag = `h${level}` as const;
  return <Tag id={headingId(children)} {...props}>{children}</Tag>;
}

const articleComponents = {
  h2: (props: ComponentProps<"h2">) => <ArticleHeading level={2} {...props} />,
  h3: (props: ComponentProps<"h3">) => <ArticleHeading level={3} {...props} />,
};

function NavigationLinks() {
  return (
    <>
      {chapters.map((chapter) => (
        <div className="docs-nav-group" key={chapter.id}>
          <a className="docs-nav-chapter" href={`#${chapter.id}`}>{chapter.title}</a>
          <ul>
            {chapter.sections.map((section) => (
              <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export default function DocsPage() {
  return (
    <>
      <a className="docs-skip-link" href="#docs-article">Skip to article</a>
      <div className="docs-layout">
        <aside className="docs-sidebar">
          <nav aria-label="Guide sections">
            <NavigationLinks />
          </nav>
        </aside>
        <details className="docs-mobile-navigation">
          <summary>Browse sections</summary>
          <nav aria-label="Guide sections">
            <NavigationLinks />
          </nav>
        </details>
        <main className="prose" id="docs-article" tabIndex={-1}>
          <Article components={articleComponents} />
        </main>
      </div>
    </>
  );
}
