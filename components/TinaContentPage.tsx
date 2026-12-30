"use client";

import { tinaField, useTina } from "tinacms/dist/react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { vizerField, vizerFile, vizerSection } from "@/lib/vizer";

type ContentRecord = Record<string, unknown>;

function string(value: unknown) {
  return typeof value === "string" ? value : "";
}

function Link({ href, label }: { href: string; label: string }) {
  const external = /^https?:\/\//.test(href);
  return <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>{label}</a>;
}

function Section({ section, index }: { section: ContentRecord; index: number }) {
  // Tina's GraphQL discriminates section unions by __typename ("PageSectionsCards"),
  // while raw JSON content uses _template ("cards") — accept both.
  const typename = string(section.__typename);
  const template = string(section._template)
    || (typename.startsWith("PageSections") ? typename.slice("PageSections".length).replace(/^./, (c) => c.toLowerCase()) : "");
  const title = string(section.title);
  const body = string(section.body);
  const image = string(section.image);
  const imageAlt = string(section.imageAlt);
  const base = `sections.${index}`;
  const wrap = vizerSection(index, template);

  if (template === "cards") {
    const cards = Array.isArray(section.cards) ? section.cards as ContentRecord[] : [];
    return <section {...wrap}>
      <h2 {...vizerField(`${base}.title`)}>{title}</h2>
      <div>{cards.map((card, cardIndex) => <article key={`${string(card.title)}-${cardIndex}`}>
        <h3 {...vizerField(`${base}.cards.${cardIndex}.title`)}>{string(card.title)}</h3>
        <p {...vizerField(`${base}.cards.${cardIndex}.body`)}>{string(card.body)}</p>
        {string(card.url) && <span {...vizerField(`${base}.cards.${cardIndex}.linkLabel`)}><Link href={string(card.url)} label={string(card.linkLabel) || "Learn more"} /></span>}
      </article>)}</div>
    </section>;
  }
  if (template === "list") {
    const items = Array.isArray(section.listItems) ? section.listItems : [];
    return <section {...wrap}>
      <h2 {...vizerField(`${base}.title`)}>{title}</h2>
      <ul>{items.map((item, itemIndex) => <li key={`${string(item)}-${itemIndex}`} {...vizerField(`${base}.listItems.${itemIndex}`)}>{string(item)}</li>)}</ul>
    </section>;
  }
  if (template === "links") {
    const links = Array.isArray(section.linkItems) ? section.linkItems as ContentRecord[] : [];
    return <section {...wrap}>
      <h2 {...vizerField(`${base}.title`)}>{title}</h2>
      <ul>{links.map((item, itemIndex) => <li key={`${string(item.url)}-${itemIndex}`} {...vizerField(`${base}.linkItems.${itemIndex}.label`)}><Link href={string(item.url)} label={string(item.label)} /></li>)}</ul>
    </section>;
  }
  if (template === "stats") {
    const stats = Array.isArray(section.statItems) ? section.statItems as ContentRecord[] : [];
    return <section {...wrap}>
      <div>{stats.map((item, itemIndex) => <div key={`${string(item.value)}-${itemIndex}`}>
        <strong {...vizerField(`${base}.statItems.${itemIndex}.value`)}>{string(item.value)}</strong>
        <p {...vizerField(`${base}.statItems.${itemIndex}.body`)}>{string(item.body)}</p>
      </div>)}</div>
    </section>;
  }
  if (template === "cta") {
    const buttons = Array.isArray(section.buttons) ? section.buttons as ContentRecord[] : [];
    return <section {...wrap}>
      <h2 {...vizerField(`${base}.title`)}>{title}</h2>
      <p {...vizerField(`${base}.body`)}>{body}</p>
      {buttons.map((button, buttonIndex) => <span key={`${string(button.url)}-${buttonIndex}`} {...vizerField(`${base}.buttons.${buttonIndex}.label`)}><Link href={string(button.url)} label={string(button.label)} /></span>)}
    </section>;
  }
  if (template === "form") {
    const formSlug = string(section.formSlug);
    return <section {...wrap}>
      <h2 {...vizerField(`${base}.title`)}>{title}</h2>
      <p {...vizerField(`${base}.body`)}>{body}</p>
      {formSlug && <Link href={`/forms/${formSlug}/`} label="Open form" />}
    </section>;
  }
  return <section {...wrap}>
    <h2 {...vizerField(`${base}.title`)}>{title}</h2>
    {body && <p {...vizerField(`${base}.body`)}>{body}</p>}
    {image && <img src={image} alt={imageAlt} {...vizerField(`${base}.image`)} />}
  </section>;
}

export default function TinaContentPage(props: { data: unknown; variables: unknown; query: string }) {
  const { data } = useTina(props as never) as { data: { page: ContentRecord } };
  const page = data.page;
  const hero = (page.hero ?? {}) as ContentRecord;
  const sections = Array.isArray(page.sections) ? page.sections as ContentRecord[] : [];
  const slug = string(page.slug);

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <main id="main-content" {...vizerFile(`pages/${slug}`)}>
    <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: string(page.title), path: `/${slug}/` }]} />
    <header>
      <p {...vizerField("hero.kicker")}>{string(hero.kicker)}</p>
      <h1 data-tina-field={tinaField(page, "title")} {...vizerField("hero.title")}>{string(hero.title) || string(page.title)}</h1>
      {string(hero.lede) && <p {...vizerField("hero.lede")}>{string(hero.lede)}</p>}
      {string(hero.image) && <img src={string(hero.image)} alt={string(hero.imageAlt)} {...vizerField("hero.image")} />}
    </header>
    {sections.map((section, index) => <Section key={`${string(section._template)}-${index}`} section={section} index={index} />)}
  </main>
  </>;
}
